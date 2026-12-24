import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installBackend } from '../src/backend.js'
import { createRuntime } from '../src/state.js'
import { maskValue } from '../src/lib.js'

// Hermetic run: every state read/write goes to a throwaway home.
const HOME = mkdtempSync(join(tmpdir(), 'dsh-tavily-switch-route-'))
process.env.DSH_HOME = HOME

const routes = new Map()

function stubContext(options = {}) {
  const store = new Map(Object.entries(options.values ?? {}))
  const readonly = new Set(options.readonly ?? [])
  const sets = []
  const credentials = {
    async resolve(ref) {
      const value = store.get(ref)
      return value === undefined ? undefined : { value, source: readonly.has(ref) ? 'env' : 'file' }
    },
    async describe(ref) {
      if (!store.has(ref)) return { configured: false, writable: true }
      return { configured: true, source: readonly.has(ref) ? 'env' : 'file', writable: !readonly.has(ref) }
    },
    async set(ref, value) {
      if (readonly.has(ref)) throw new Error(`read-only ${ref}`)
      sets.push({ ref, value })
      store.set(ref, value)
    },
    async unset(ref) {
      if (readonly.has(ref)) throw new Error(`read-only ${ref}`)
      sets.push({ ref })
      store.delete(ref)
    },
  }
  const ctx = {
    credentials,
    effect(run) { run(); return () => {} },
    webServer: {
      register(entry) { routes.set(entry.path, entry.handler); return () => {} },
    },
  }
  const runtime = options.runtime ?? createRuntime()
  installBackend(ctx, runtime)
  return { credentials, sets, runtime }
}

let lastRes = null

function callRoute(path, init = {}) {
  const handler = routes.get(path)
  assert.ok(handler, `route ${path} not registered`)
  return new Promise((resolve) => {
    // An EventEmitter so a test can simulate the browser dropping the
    // connection (the pill's hover ending while the request is in flight).
    const res = new EventEmitter()
    res.status = 0
    res.writeHead = function (code) { this.status = code }
    res.end = function (payload) { resolve({ status: this.status, body: JSON.parse(payload) }) }
    lastRes = res
    const req = new EventEmitter()
    req.method = init.method ?? 'GET'
    req.url = path + (init.query ?? '')
    process.nextTick(() => {
      if (init.body !== undefined) req.emit('data', Buffer.from(JSON.stringify(init.body)))
      req.emit('end')
    })
    handler(req, res)
  })
}

function stateFile() {
  return join(HOME, 'tavily-switch.json')
}

const KEY_A = 'tvly-dev-aaaaaaaaaaaaaaaa'
const KEY_B = 'tvly-dev-bbbbbbbbbbbbbbbb'

test('GET /api/tavily-manager loads with defaults', async () => {
  stubContext()
  const res = await callRoute('/api/tavily-manager')
  assert.equal(res.status, 200)
  assert.equal(res.body.ok, true)
  assert.equal(res.body.enabled, true)
  assert.deepEqual(res.body.keys, [])
  assert.equal(res.body.strategy, 'rotate')
})

test('POST /api/tavily-manager saves keys via credentials', async () => {
  const { sets } = stubContext()
  const res = await callRoute('/api/tavily-manager', {
    method: 'POST',
    body: { enabled: true, strategy: 'rotate', add: [KEY_A], remove: [] },
  })
  assert.equal(res.status, 200)
  assert.equal(res.body.ok, true)
  assert.equal(res.body.enabled, true)
  assert.equal(res.body.keys.length, 1)
  assert.deepEqual(sets, [
    { ref: 'TAVILY_API_KEYS', value: KEY_A },
    { ref: 'TAVILY_API_KEY', value: KEY_A },
  ])
})

test('POST toggles the switch and persists it', async () => {
  const { runtime } = stubContext()
  const off = await callRoute('/api/tavily-manager', {
    method: 'POST',
    body: { enabled: false, strategy: 'rotate', add: [], remove: [] },
  })
  assert.equal(off.status, 200)
  assert.equal(off.body.enabled, false)
  assert.equal(runtime.enabled, false)
  assert.equal(existsSync(stateFile()), true)
  assert.equal(JSON.parse(readFileSync(stateFile(), 'utf8')).enabled, false)

  const on = await callRoute('/api/tavily-manager', {
    method: 'POST',
    body: { enabled: true, strategy: 'rotate', add: [], remove: [] },
  })
  assert.equal(on.body.enabled, true)
  assert.equal(runtime.enabled, true)
  assert.equal(JSON.parse(readFileSync(stateFile(), 'utf8')).enabled, true)
})

test('GET /api/tavily-manager reveal returns the raw value for a known key', async () => {
  stubContext({ values: { TAVILY_API_KEYS: KEY_A } })
  const masked = maskValue(KEY_A)
  const res = await callRoute('/api/tavily-manager', { query: '?reveal=' + encodeURIComponent(masked) })
  assert.equal(res.status, 200)
  assert.equal(res.body.value, KEY_A)
})

test('an inherited TAVILY_API_KEY does not resurrect a key deleted from the list', async () => {
  stubContext({ values: { TAVILY_API_KEYS: `${KEY_A},${KEY_B}`, TAVILY_API_KEY: KEY_A }, readonly: ['TAVILY_API_KEY'] })
  const before = await callRoute('/api/tavily-manager')
  assert.equal(before.body.keys.length, 2)

  const res = await callRoute('/api/tavily-manager', { method: 'POST', body: { enabled: true, strategy: 'rotate', add: [], remove: [before.body.keys[0].masked] } })
  assert.equal(res.status, 200)
  assert.equal(res.body.keys.length, 1)
})

test('a read-only TAVILY_API_KEYS is refused before anything is written', async () => {
  const { sets } = stubContext({ values: { TAVILY_API_KEYS: KEY_A }, readonly: ['TAVILY_API_KEYS', 'TAVILY_API_KEY'] })
  const res = await callRoute('/api/tavily-manager', { method: 'POST', body: { enabled: true, strategy: 'rotate', add: [KEY_B], remove: [] } })
  assert.equal(res.status, 409)
  assert.match(res.body.error, /read-only by the launching environment/)
  assert.deepEqual(sets, [])
})

test('a pure switch toggle never rewrites read-only keys', async () => {
  const { sets } = stubContext({ values: { TAVILY_API_KEYS: KEY_A }, readonly: ['TAVILY_API_KEYS', 'TAVILY_API_KEY'] })
  const res = await callRoute('/api/tavily-manager', { method: 'POST', body: { enabled: false, strategy: 'rotate', add: [], remove: [] } })
  assert.equal(res.status, 200, 'a toggle must not be refused by read-only keys')
  assert.equal(res.body.ok, true)
  assert.equal(res.body.enabled, false)
  assert.deepEqual(sets, [], 'toggling the switch must not touch credentials')
})

test('GET /api/tavily-usage reports no keys without throwing', async () => {
  stubContext()
  const res = await callRoute('/api/tavily-usage')
  assert.equal(res.status, 200)
  assert.equal(res.body.ok, false)
  assert.match(res.body.error, /no Tavily API key configured/)
})

test('GET /api/tavily-usage returns per-key usage with a stubbed fetch', async () => {
  stubContext({ values: { TAVILY_API_KEYS: KEY_A } })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({
    key: { usage: 42, limit: null, search_usage: 30, extract_usage: 12 },
    account: { current_plan: 'Researcher', plan_usage: 42, plan_limit: 100, search_usage: 30, extract_usage: 12 },
  }), { status: 200, headers: { 'content-type': 'application/json' } })
  try {
    const res = await callRoute('/api/tavily-usage')
    assert.equal(res.status, 200)
    assert.equal(res.body.ok, true)
    assert.equal(res.body.perKey.length, 1)
    assert.equal(res.body.perKey[0].ok, true)
    assert.equal(res.body.perKey[0].planUsage, 42)
    assert.equal(res.body.perKey[0].currentPlan, 'Researcher', 'the account names the plan `current_plan`')
    assert.equal(res.body.totals.planLimit, 100)
    assert.equal(res.body.totals.currentPlan, 'Researcher')
    assert.deepEqual(res.body.totals.breakdown, { search: 30, extract: 12, crawl: null, map: null, research: null, paygo: null })
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('GET /api/tavily-usage?fresh=1 bypasses the read cache (the pill hover probe)', async () => {
  stubContext({ values: { TAVILY_API_KEYS: KEY_A } })
  const originalFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response(JSON.stringify({
      key: { usage: calls, limit: 100 },
      account: { plan_usage: calls, plan_limit: 100 },
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    await callRoute('/api/tavily-usage')
    assert.equal(calls, 1)
    await callRoute('/api/tavily-usage')
    assert.equal(calls, 1, 'a second read inside the TTL must be served from the cache')

    const fresh = await callRoute('/api/tavily-usage', { query: '?fresh=1' })
    assert.equal(calls, 2, '?fresh=1 must re-read from Tavily')
    assert.equal(fresh.body.totals.planUsage, 2)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('a dropped client aborts the outbound usage read (the endpoint is rate limited)', async () => {
  stubContext({ values: { TAVILY_API_KEYS: KEY_A } })
  const originalFetch = globalThis.fetch
  let signalWasAborted = false
  globalThis.fetch = async (_url, init) => {
    if (init !== undefined && init.signal !== undefined && init.signal.aborted) {
      signalWasAborted = true
      const error = new Error('aborted')
      error.name = 'AbortError'
      throw error
    }
    return new Response(JSON.stringify({ account: { plan_usage: 1, plan_limit: 10 } }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const pending = callRoute('/api/tavily-usage', { query: '?fresh=1' })
    // The pointer left before Tavily answered, so the browser drops the connection.
    lastRes.emit('close')
    await pending
    assert.equal(signalWasAborted, true, 'the outbound Tavily read must be aborted along with the client')
  } finally {
    globalThis.fetch = originalFetch
  }
})
