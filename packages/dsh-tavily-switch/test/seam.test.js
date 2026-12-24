/**
 * Live seam verification against the real @deepseek-ai packages the plugin
 * targets. This is the cross-version gate: it boots the real Cordis context and
 * the real `ctx.web` WebRuntime, registers the plugin's provider, and proves
 * the switch routes the stock `web_search` seam correctly.
 *
 * The whole suite runs unchanged against 0.1.5 / 0.1.6 / 0.1.7+; where a newer
 * API is absent (the peer-compatibility gate arrived in 0.1.7) the relevant
 * assertion is skipped rather than failing.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import { WebRuntime } from '@deepseek-ai/dsh-web'
import * as appBoot from '@deepseek-ai/dsh-app-boot'
import { installSearchProvider } from '../src/provider.js'
import { OFFICIAL_PROVIDER_ID } from '../src/lib.js'

const here = dirname(fileURLToPath(import.meta.url))
const manifest = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'))

// A namespace import keeps this file loadable on releases that predate the
// export (a named import is a link-time SyntaxError, which no try/catch sees).
const evaluatePluginCompatibility = typeof appBoot.evaluatePluginCompatibility === 'function'
  ? appBoot.evaluatePluginCompatibility
  : undefined

test('package.json declares peers the running dsh version satisfies', (t) => {
  if (evaluatePluginCompatibility === undefined) {
    // 0.1.5 / 0.1.6 have no peer gate at all, so there is nothing to evaluate.
    t.skip('this dsh release predates evaluatePluginCompatibility (added in 0.1.7)')
    return
  }
  const issue = evaluatePluginCompatibility(manifest)
  assert.equal(issue, undefined, JSON.stringify(issue))
})

test('the real web seam selects the pinned tavily provider and enforces maxResults', async () => {
  const ctx = new Context()
  await ctx.plugin(WebRuntime, { searchProvider: 'tavily', fetchProvider: 'http' })
  assert.ok(ctx.web, 'ctx.web must be available')

  // The official provider my switch delegates to when OFF.
  const official = {
    id: OFFICIAL_PROVIDER_ID,
    available: () => true,
    search: async (request) => ({ sources: [{ url: 'https://official/' + request.query }], truncated: false }),
  }
  ctx.web.registerSearchProvider(official)

  // The plugin reads the seam's provider map to find the official provider.
  assert.ok(ctx.web.searchProviders instanceof Map, 'searchProviders must be readable at runtime')
  assert.equal(ctx.web.searchProviders.get(OFFICIAL_PROVIDER_ID), official)

  const runtime = { enabled: true, keys: ['k1'], rotation: 0, usageCache: new Map() }
  const dispose = installSearchProvider(ctx, runtime)
  assert.ok(ctx.web.searchProviders.get('tavily'), 'tavily provider must be registered')

  // ON → Tavily.
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({
    results: [
      { url: 'https://a.com', title: 'A', content: 'snippet' },
      { url: 'https://b.com', title: 'B', content: 'snippet' },
    ],
  }), { status: 200, headers: { 'content-type': 'application/json' } })
  try {
    const on = await ctx.web.search({ query: 'q', maxResults: 1 })
    assert.deepEqual(on.sources, [{ url: 'https://a.com', title: 'A', snippet: 'snippet' }])
    assert.equal(on.truncated, true, 'the seam truncates to maxResults')
  } finally {
    globalThis.fetch = originalFetch
  }

  // OFF → official.
  runtime.enabled = false
  runtime.keys = []
  const off = await ctx.web.search({ query: 'delegate', maxResults: 3 })
  assert.deepEqual(off.sources, [{ url: 'https://official/delegate' }])

  dispose()
  await ctx.fiber.dispose()
})

test('OFF with no official provider makes the pinned provider unavailable (correct seam error)', async () => {
  const ctx = new Context()
  await ctx.plugin(WebRuntime, { searchProvider: 'tavily', fetchProvider: 'http' })
  const runtime = { enabled: false, keys: [], rotation: 0, usageCache: new Map() }
  installSearchProvider(ctx, runtime)
  await assert.rejects(() => ctx.web.search({ query: 'q' }), (error) => {
    assert.equal(error.code, 'WEB_PROVIDER_CONFIGURED_UNAVAILABLE')
    assert.match(String(error), /configured web provider "tavily" is registered but unavailable/)
    return true
  })
  await ctx.fiber.dispose()
})
