import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply, inject, name } from '../src/index.js'
import { OFFICIAL_PROVIDER_ID, TAVILY_KEYS_REF } from '../src/lib.js'

process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'dsh-tavily-switch-index-'))

function bench() {
  const searchProviders = new Map()
  const routes = new Map()
  const toolDefinitions = []
  const teardowns = []

  const credentials = {
    async resolve() { return undefined },
    async set() {},
    async unset() {},
    async describe() { return { configured: false, writable: true } },
  }

  const ctx = {
    logger: { info() {}, warn() {}, error() {} },
    web: {
      searchProviders,
      registerSearchProvider(provider) {
        searchProviders.set(provider.id, provider)
        return () => searchProviders.delete(provider.id)
      },
    },
    credentials,
    tools: {
      register(definition) {
        toolDefinitions.push(definition)
        return () => {}
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route.handler)
        return () => routes.delete(route.path)
      },
    },
    get(key) { return key === 'credentials' ? credentials : key === 'web' ? ctx.web : undefined },
    effect(callback) { teardowns.push(callback()) },
  }

  apply(ctx)
  return { searchProviders, routes, toolDefinitions, teardowns }
}

test('the plugin declares exactly the services it consumes', () => {
  assert.equal(name, 'dsh-tavily-switch')
  assert.deepEqual(inject, ['web', 'tools', 'webServer', 'credentials', 'systemPrompt'])
})

test('composing the plugin registers the tavily search provider', () => {
  const { searchProviders } = bench()
  assert.ok(searchProviders.has('tavily'), 'tavily provider must be registered')
  assert.equal(searchProviders.has(OFFICIAL_PROVIDER_ID), false, 'the official provider is registered by the harness, not this plugin')
})

test('the switch and usage routes come up', () => {
  const { routes } = bench()
  assert.ok(routes.has('/api/tavily-usage'), '/api/tavily-usage must be served')
  assert.ok(routes.has('/api/tavily-manager'), '/api/tavily-manager must be served')
})

test('teardown unregisters the provider and routes', () => {
  const { searchProviders, routes, teardowns } = bench()
  assert.ok(teardowns.length >= 1, 'apply must hand the fiber its teardowns')
  for (const teardown of teardowns) teardown()
  assert.equal(searchProviders.has('tavily'), false, 'unloading the row must leave the provider unregistered')
  assert.deepEqual([...routes.keys()], [], 'the routes are fiber effects as well')
})

test('the provider is registered under the id the bundle patch pins', () => {
  const { searchProviders } = bench()
  const provider = searchProviders.get('tavily')
  assert.equal(provider.id, 'tavily')
  assert.equal(typeof provider.available, 'function')
  assert.equal(typeof provider.search, 'function')
})

test('composing the plugin also registers the five direct Tavily tools', () => {
  const { toolDefinitions } = bench()
  const names = toolDefinitions.map((definition) => definition.name)
  for (const expected of ['tavily_search', 'tavily_extract', 'tavily_map', 'tavily_crawl', 'tavily_research']) {
    assert.ok(names.includes(expected), `expected ${expected} in ${names.join(', ')}`)
  }
})

test('credentials reference used by the tools is the comma-separated list ref', () => {
  assert.equal(TAVILY_KEYS_REF, 'TAVILY_API_KEYS')
})
