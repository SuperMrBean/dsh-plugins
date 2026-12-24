import { test } from 'node:test'
import assert from 'node:assert/strict'
import { installSearchProvider, projectSearch } from '../src/provider.js'
import { OFFICIAL_PROVIDER_ID, TAVILY_KEYS_REF } from '../src/lib.js'

function makeCtx({ keys, enabled = true, official } = {}) {
  const searchProviders = new Map()
  if (official) searchProviders.set(OFFICIAL_PROVIDER_ID, official)
  const ctx = {
    web: {
      searchProviders,
      registerSearchProvider(provider) {
        searchProviders.set(provider.id, provider)
        return () => searchProviders.delete(provider.id)
      },
    },
    credentials: {
      async resolve(ref) {
        if (ref === TAVILY_KEYS_REF && keys !== undefined) return { value: keys.join(','), source: 'test' }
        return undefined
      },
    },
    logger: { info() {}, warn() {}, error() {} },
  }
  const runtime = { enabled, keys: keys ?? [], rotation: 0, usageCache: new Map() }
  const dispose = installSearchProvider(ctx, runtime)
  const provider = searchProviders.get('tavily')
  return { ctx, runtime, provider, dispose, searchProviders }
}

test('projectSearch maps Tavily results into the seam shape', () => {
  const out = projectSearch({
    answer: 'hello',
    results: [
      { url: 'https://a.com', title: 'A', content: 'snippet a', published_date: '2024-01-01', score: 0.9, raw_content: 'x' },
      { url: '', title: 'no url' },
      null,
    ],
  })
  assert.equal(out.content, 'hello')
  assert.equal(out.truncated, false)
  assert.deepEqual(out.sources, [
    { url: 'https://a.com', title: 'A', snippet: 'snippet a', publishedAt: '2024-01-01' },
  ])
})

test('provider is available when enabled and keys are cached', async () => {
  const { provider, dispose } = makeCtx({ keys: ['k1'] })
  assert.equal(provider.available(), true)
  dispose()
})

test('provider is unavailable when enabled but no keys', () => {
  const { provider } = makeCtx({ keys: [] })
  assert.equal(provider.available(), false)
})

test('provider is available when disabled and the official provider is available', () => {
  const official = { id: OFFICIAL_PROVIDER_ID, available: () => true, search: async () => ({}) }
  const { provider } = makeCtx({ keys: [], enabled: false, official })
  assert.equal(provider.available(), true)
})

test('provider is unavailable when disabled and the official provider is absent', () => {
  const { provider } = makeCtx({ keys: [], enabled: false })
  assert.equal(provider.available(), false)
})

test('disabled provider delegates search to the official provider', async () => {
  const official = {
    id: OFFICIAL_PROVIDER_ID,
    available: () => true,
    async search(request) { return { sources: [{ url: 'https://official/' + request.query }], truncated: false } },
  }
  const { provider } = makeCtx({ keys: [], enabled: false, official })
  const result = await provider.search({ query: 'q', maxResults: 3 })
  assert.deepEqual(result.sources, [{ url: 'https://official/q' }])
})

test('disabled provider throws when official is missing', async () => {
  const { provider } = makeCtx({ keys: [], enabled: false })
  await assert.rejects(() => provider.search({ query: 'q' }), /built-in DeepSeek search provider is unavailable/)
})

test('enabled provider searches Tavily and returns projected results', async () => {
  const { provider } = makeCtx({ keys: ['k1'] })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'https://api.tavily.com/search')
    assert.equal(init.headers.authorization, 'Bearer k1')
    return new Response(JSON.stringify({ results: [{ url: 'https://r.com', title: 'R', content: 'c' }] }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const result = await provider.search({ query: 'hello', maxResults: 5 })
    assert.deepEqual(result.sources, [{ url: 'https://r.com', title: 'R', snippet: 'c' }])
    assert.equal(result.truncated, false)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('quota failover: a 429 on the first key rotates to the second', async () => {
  const { provider, runtime } = makeCtx({ keys: ['key-a', 'key-b'] })
  const calls = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (_url, init) => {
    calls.push(init.headers.authorization)
    if (init.headers.authorization === 'Bearer key-a') return new Response('', { status: 429 })
    return new Response(JSON.stringify({ results: [{ url: 'https://ok.com' }] }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const result = await provider.search({ query: 'q', maxResults: 5 })
    assert.equal(calls.length, 2)
    assert.deepEqual(calls, ['Bearer key-a', 'Bearer key-b'])
    assert.deepEqual(result.sources, [{ url: 'https://ok.com' }])
    assert.equal(runtime.rotation, 0, 'rotation wraps back after the second key succeeds')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('failover: a 401 also rotates past the key', async () => {
  const { provider } = makeCtx({ keys: ['bad', 'good'] })
  const calls = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (_url, init) => {
    calls.push(init.headers.authorization)
    if (init.headers.authorization === 'Bearer bad') return new Response('', { status: 401 })
    return new Response(JSON.stringify({ results: [{ url: 'https://good.com' }] }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    await provider.search({ query: 'q' })
    assert.deepEqual(calls, ['Bearer bad', 'Bearer good'])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('failover: all keys exhausted throws a clear error', async () => {
  const { provider } = makeCtx({ keys: ['a', 'b'] })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response('', { status: 429 })
  try {
    await assert.rejects(() => provider.search({ query: 'q' }), /all 2 configured key\(s\) failed \(last HTTP 429\)/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('enabled provider throws when no keys are configured', async () => {
  const { provider } = makeCtx({ keys: [] })
  await assert.rejects(() => provider.search({ query: 'q' }), /no Tavily API key is configured/)
})

test('activity records Tavily as the serving backend while the switch is ON', async () => {
  const { runtime, provider } = makeCtx({ keys: ['k1'] })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ results: [] }), { status: 200, headers: { 'content-type': 'application/json' } })
  try {
    await provider.search({ query: 'q' })
    assert.equal(runtime.activity.lastBackend, 'tavily')
    assert.equal(runtime.activity.counts.tavily, 1)
    assert.equal(runtime.activity.counts.official, 0)
    assert.equal(typeof runtime.activity.lastAt, 'number')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('activity records the official search as the serving backend while the switch is OFF', async () => {
  const official = { id: OFFICIAL_PROVIDER_ID, available: () => true, search: async () => ({ sources: [], truncated: false }) }
  const { runtime, provider } = makeCtx({ keys: ['k1'], enabled: false, official })
  const result = await provider.search({ query: 'q' })
  assert.deepEqual(result, { sources: [], truncated: false })
  assert.equal(runtime.activity.lastBackend, 'official')
  assert.equal(runtime.activity.counts.official, 1)
  assert.equal(runtime.activity.counts.tavily, 0)
})
