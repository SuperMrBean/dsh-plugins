import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildExtractBody,
  buildNavBody,
  buildResearchBody,
  buildSearchBody,
  installTavilyTools,
  normalizeExtractArgs,
  normalizeNavArgs,
  normalizeResearchArgs,
  normalizeSearchArgs,
  projectCrawl,
  projectExtract,
  projectMap,
  projectResearch,
  projectSearch,
} from '../src/tools.js'
import { TAVILY_KEYS_REF, TAVILY_PRIMARY_REF } from '../src/lib.js'

/* ------------------------------------------------------------------ *
 * Pure argument normalization, body building, and projection.
 * ------------------------------------------------------------------ */

test('normalizeExtractArgs: urls required, absolute http(s), trimmed', () => {
  assert.throws(() => normalizeExtractArgs({}), /at least one URL/)
  assert.throws(() => normalizeExtractArgs({ urls: [] }), /at least one URL/)
  assert.throws(() => normalizeExtractArgs({ urls: ['not a url'] }), /absolute URL/)
  assert.throws(() => normalizeExtractArgs({ urls: ['ftp://x.com'] }), /HTTP or HTTPS/)
  assert.deepEqual(normalizeExtractArgs({ urls: ['  https://a.com  '] }).urls, ['https://a.com'])
})

test('normalizeExtractArgs: optional fields validated', () => {
  const args = normalizeExtractArgs({ urls: ['https://a.com'], extract_depth: 'advanced', include_images: true, format: 'text', include_favicon: false, query: '  q  ' })
  assert.equal(args.extractDepth, 'advanced')
  assert.equal(args.includeImages, true)
  assert.equal(args.format, 'text')
  assert.equal(args.includeFavicon, false)
  assert.equal(args.query, 'q')
  assert.throws(() => normalizeExtractArgs({ urls: ['https://a.com'], extract_depth: 'deep' }), /one of basic, advanced/)
  assert.throws(() => normalizeExtractArgs({ urls: ['https://a.com'], include_images: 'yes' }), /must be a boolean/)
})

test('buildExtractBody: only includes provided fields', () => {
  assert.deepEqual(buildExtractBody({ urls: ['https://a.com'], extractDepth: 'advanced', includeImages: true }), {
    urls: ['https://a.com'],
    extract_depth: 'advanced',
    include_images: true,
  })
})

test('normalizeNavArgs: map requires absolute http(s) url', () => {
  assert.throws(() => normalizeNavArgs({}, { crawl: false }), /absolute URL/)
  assert.equal(normalizeNavArgs({ url: 'https://a.com' }, { crawl: false }).url, 'https://a.com')
  assert.equal(normalizeNavArgs({ url: 'https://a.com' }, { crawl: false }).crawl, false)
})

test('normalizeNavArgs: positive ints and string lists validated', () => {
  assert.equal(normalizeNavArgs({ url: 'https://a.com', max_depth: 2, max_breadth: 3 }, { crawl: false }).maxDepth, 2)
  assert.throws(() => normalizeNavArgs({ url: 'https://a.com', max_depth: 0 }, { crawl: false }), /positive integer/)
  assert.deepEqual(normalizeNavArgs({ url: 'https://a.com', select_paths: [' /a ', 'b'] }, { crawl: false }).selectPaths, ['/a', 'b'])
  assert.throws(() => normalizeNavArgs({ url: 'https://a.com', select_paths: [1] }, { crawl: false }), /non-empty string/)
})

test('normalizeNavArgs: crawl adds its own optional fields', () => {
  const args = normalizeNavArgs({ url: 'https://a.com', extract_depth: 'advanced', format: 'markdown', chunks_per_source: 5 }, { crawl: true })
  assert.equal(args.crawl, true)
  assert.equal(args.extractDepth, 'advanced')
  assert.equal(args.format, 'markdown')
  assert.equal(args.chunksPerSource, 5)
  const map = normalizeNavArgs({ url: 'https://a.com', extract_depth: 'advanced' }, { crawl: false })
  assert.equal(map.extractDepth, undefined)
})

test('buildNavBody: map vs crawl bodies', () => {
  assert.deepEqual(buildNavBody({ crawl: false, url: 'https://a.com', instructions: 'blog', maxDepth: 2 }), {
    url: 'https://a.com',
    instructions: 'blog',
    max_depth: 2,
  })
  assert.deepEqual(buildNavBody({ crawl: true, url: 'https://a.com', extractDepth: 'advanced', format: 'markdown', chunksPerSource: 4 }), {
    url: 'https://a.com',
    extract_depth: 'advanced',
    format: 'markdown',
  })
})

test('buildNavBody: chunks_per_source only sent alongside instructions', () => {
  assert.deepEqual(buildNavBody({ crawl: true, url: 'https://a.com', instructions: 'blog', chunksPerSource: 4 }), {
    url: 'https://a.com',
    instructions: 'blog',
    chunks_per_source: 4,
  })
})

test('normalizeSearchArgs: query required, defaults and clamping', () => {
  assert.throws(() => normalizeSearchArgs({}), /non-empty string/)
  const args = normalizeSearchArgs({ query: '  hello  ' })
  assert.equal(args.query, 'hello')
  assert.equal(args.maxResults, 5)
  assert.equal(args.searchDepth, 'basic')
  assert.equal(args.topic, 'general')
  assert.equal(args.days, undefined)
  assert.equal(args.includeAnswer, false)
  assert.deepEqual(args.includeDomains, [])
  assert.deepEqual(args.excludeDomains, [])
})

test('normalizeSearchArgs: advanced/news/domain filters', () => {
  const args = normalizeSearchArgs({ query: 'x', search_depth: 'advanced', topic: 'news', days: 7, include_answer: true, max_results: 30, include_domains: ['a.com', ''], exclude_domains: 'nope' })
  assert.equal(args.searchDepth, 'advanced')
  assert.equal(args.topic, 'news')
  assert.equal(args.days, 7)
  assert.equal(args.includeAnswer, true)
  assert.equal(args.maxResults, 20)
  assert.deepEqual(args.includeDomains, ['a.com'])
  assert.deepEqual(args.excludeDomains, [])
})

test('buildSearchBody: news topic only adds days, include flags, domain filters', () => {
  assert.deepEqual(buildSearchBody({ query: 'q', maxResults: 5, searchDepth: 'basic', topic: 'general', days: 7, includeAnswer: false, includeRawContent: false, includeDomains: [], excludeDomains: [] }), {
    query: 'q',
    max_results: 5,
    search_depth: 'basic',
  })
  assert.deepEqual(buildSearchBody({ query: 'q', maxResults: 5, searchDepth: 'basic', topic: 'news', days: 3, includeAnswer: true, includeRawContent: true, includeDomains: ['a.com'], excludeDomains: ['b.com'] }), {
    query: 'q',
    max_results: 5,
    search_depth: 'basic',
    topic: 'news',
    days: 3,
    include_answer: true,
    include_raw_content: true,
    include_domains: ['a.com'],
    exclude_domains: ['b.com'],
  })
})

test('normalizeResearchArgs: query required, model/citation validated', () => {
  assert.throws(() => normalizeResearchArgs({}), /non-empty string/)
  const args = normalizeResearchArgs({ query: '  who won?  ', model: 'pro', citation_format: 'mla' })
  assert.equal(args.query, 'who won?')
  assert.equal(args.model, 'pro')
  assert.equal(args.citationFormat, 'mla')
  assert.throws(() => normalizeResearchArgs({ query: 'x', model: 'huge' }), /one of mini, pro, auto/)
})

test('buildResearchBody: maps query to the API `input` field', () => {
  assert.deepEqual(buildResearchBody({ query: 'q', model: 'auto', citationFormat: undefined }), { input: 'q', model: 'auto' })
})

test('projectExtract: pages, failures, response time', () => {
  const out = projectExtract({
    results: [
      { url: 'https://a.com', raw_content: 'text', images: ['i.png', 42], favicon: 'f.ico' },
      { url: '' },
    ],
    failed_results: [{ url: 'https://bad.com', error: 'timeout' }],
    response_time: 123,
  })
  assert.deepEqual(out.results, [{ url: 'https://a.com', rawContent: 'text', images: ['i.png'], favicon: 'f.ico' }])
  assert.deepEqual(out.failedResults, [{ url: 'https://bad.com', error: 'timeout' }])
  assert.equal(out.responseTime, 123)
})

test('projectMap: urls and baseUrl', () => {
  const out = projectMap({ base_url: 'https://a.com', results: ['https://a.com/x', { url: 'https://a.com/y' }, null], response_time: 5 })
  assert.equal(out.baseUrl, 'https://a.com')
  assert.deepEqual(out.urls, ['https://a.com/x', 'https://a.com/y'])
  assert.equal(out.responseTime, 5)
})

test('projectCrawl: pages and baseUrl', () => {
  const out = projectCrawl({ base_url: 'https://a.com', results: [{ url: 'https://a.com/p', raw_content: 'c' }] })
  assert.equal(out.baseUrl, 'https://a.com')
  assert.deepEqual(out.results, [{ url: 'https://a.com/p', rawContent: 'c' }])
  assert.equal(out.responseTime, undefined)
})

test('projectSearch: maps results, drops empty urls, trims long raw content', () => {
  const out = projectSearch({
    answer: 'hello',
    results: [
      { url: 'https://a.com', title: 'A', content: 'snippet a', published_date: '2024-01-01', score: 0.9, raw_content: 'x'.repeat(5000) },
      { url: '', title: 'no url' },
      null,
    ],
  })
  assert.equal(out.answer, 'hello')
  assert.equal(out.results.length, 1)
  assert.equal(out.results[0].url, 'https://a.com')
  assert.equal(out.results[0].title, 'A')
  assert.equal(out.results[0].content, 'snippet a')
  assert.equal(out.results[0].publishedAt, '2024-01-01')
  assert.equal(out.results[0].score, 0.9)
  assert.equal(out.results[0].rawContent.endsWith('…'), true)
  assert.equal(out.results[0].rawContent.length, 4001)
})

test('projectResearch: completed payload', () => {
  const out = projectResearch({
    request_id: 'req-1',
    status: 'completed',
    model: 'pro',
    content: 'the report',
    sources: [{ url: 'https://a.com', title: 'A' }, { url: '' }],
  })
  assert.equal(out.requestId, 'req-1')
  assert.equal(out.status, 'completed')
  assert.equal(out.model, 'pro')
  assert.equal(out.content, 'the report')
  assert.deepEqual(out.sources, [{ url: 'https://a.com', title: 'A' }])
})

/* ------------------------------------------------------------------ *
 * Switch gate, rotation, and failover via a mock context.
 * ------------------------------------------------------------------ */

function makeCtx({ enabled = true, keys = ['k1'], researchPollMs, credentials } = {}) {
  const registered = []
  const ctx = {
    tools: {
      register(definition) {
        registered.push(definition)
        return () => {}
      },
    },
    credentials: credentials ?? {
      async resolve(ref) {
        if (ref === TAVILY_KEYS_REF) return { value: keys.join(','), source: 'test' }
        return undefined
      },
    },
    logger: { info() {}, warn() {}, error() {} },
    get() { return undefined },
  }
  const runtime = { enabled, keys, rotation: 0, usageCache: new Map(), researchPollMs }
  const dispose = installTavilyTools(ctx, runtime)
  return { ctx, runtime, registered, dispose }
}

function findTool(registered, name) {
  const tool = registered.find((definition) => definition.name === name)
  assert.ok(tool, `tool ${name} must be registered`)
  return tool
}

test('installing registers the five switch-aware tools', () => {
  const { registered, dispose } = makeCtx()
  const names = registered.map((definition) => definition.name)
  for (const name of ['tavily_search', 'tavily_extract', 'tavily_map', 'tavily_crawl', 'tavily_research']) {
    assert.ok(names.includes(name), `expected ${name} in ${names.join(', ')}`)
  }
  dispose()
})

test('every tool throws a clear OFF error while the switch is off, without calling Tavily', async () => {
  const calls = []
  const { ctx, registered, runtime } = makeCtx({ enabled: false, keys: ['k1'] })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => { calls.push(1); return new Response('{}', { status: 200 }) }
  try {
    for (const name of ['tavily_search', 'tavily_extract', 'tavily_map', 'tavily_crawl', 'tavily_research']) {
      const tool = findTool(registered, name)
      const args = name === 'tavily_search' || name === 'tavily_research'
        ? { query: 'q' }
        : name === 'tavily_extract'
          ? { urls: ['https://a.com'] }
          : { url: 'https://a.com' }
      await assert.rejects(() => tool.execute(args, { signal: undefined }), /Tavily is OFF/, `${name} must refuse while OFF`)
    }
    assert.equal(calls.length, 0, 'no Tavily HTTP call may happen while OFF')
  } finally {
    globalThis.fetch = originalFetch
    runtime.enabled = false
  }
})

test('tavily_extract: ON calls Tavily and rotates past a 429 key', async () => {
  const { ctx, runtime, registered } = makeCtx({ enabled: true, keys: ['bad', 'good'] })
  const bodies = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const auth = init.headers.authorization
    bodies.push({ url: String(url), auth, body: JSON.parse(init.body) })
    if (auth === 'Bearer bad') return new Response(JSON.stringify({ error: 'quota' }), { status: 429, headers: { 'content-type': 'application/json' } })
    return new Response(JSON.stringify({ results: [{ url: 'https://a.com', raw_content: 'hi' }] }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const tool = findTool(registered, 'tavily_extract')
    const out = await tool.execute({ urls: ['https://a.com'] }, { signal: undefined })
    assert.equal(bodies.length, 2, 'one 429 then one success')
    assert.equal(bodies[0].auth, 'Bearer bad')
    assert.equal(bodies[1].auth, 'Bearer good')
    assert.equal(bodies[1].url, 'https://api.tavily.com/extract')
    assert.deepEqual(bodies[1].body, { urls: ['https://a.com'] })
    assert.deepEqual(out.results, [{ url: 'https://a.com', rawContent: 'hi' }])
    assert.equal(runtime.rotation, 0, 'rotation advances from bad(0) to good(1), then wraps to 0')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('tavily_extract: ON with no keys errors clearly', async () => {
  const { registered } = makeCtx({ enabled: true, keys: [] })
  const tool = findTool(registered, 'tavily_extract')
  await assert.rejects(() => tool.execute({ urls: ['https://a.com'] }, { signal: undefined }), /no Tavily API key is configured/)
})

test('tools fall back to the primary TAVILY_API_KEY when the list is unset', async () => {
  const { registered } = makeCtx({
    enabled: true,
    keys: [],
    credentials: {
      async resolve(ref) {
        if (ref === TAVILY_PRIMARY_REF) return { value: 'primary-only', source: 'test' }
        return undefined
      },
    },
  })
  const originalFetch = globalThis.fetch
  let usedAuth = null
  globalThis.fetch = async (_url, init) => {
    usedAuth = init.headers.authorization
    return new Response(JSON.stringify({ results: [{ url: 'https://a.com', raw_content: 'hi' }] }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const tool = findTool(registered, 'tavily_extract')
    const out = await tool.execute({ urls: ['https://a.com'] }, { signal: undefined })
    assert.equal(usedAuth, 'Bearer primary-only')
    assert.deepEqual(out.results, [{ url: 'https://a.com', rawContent: 'hi' }])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('tavily_research: create then poll to completion', async () => {
  const { registered } = makeCtx({ enabled: true, keys: ['k1'], researchPollMs: 1 })
  let polls = 0
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u === 'https://api.tavily.com/research' && init.method === 'POST') {
      return new Response(JSON.stringify({ request_id: 'req-1', status: 'running' }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (u === 'https://api.tavily.com/research/req-1') {
      polls++
      const payload = polls === 1
        ? { request_id: 'req-1', status: 'running' }
        : { request_id: 'req-1', status: 'completed', content: 'the report', sources: [{ url: 'https://a.com', title: 'A' }] }
      return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    throw new Error('unexpected url ' + u)
  }
  try {
    const tool = findTool(registered, 'tavily_research')
    const out = await tool.execute({ query: 'who won?' }, { signal: undefined })
    assert.equal(out.requestId, 'req-1')
    assert.equal(out.status, 'completed')
    assert.equal(out.content, 'the report')
    assert.deepEqual(out.sources, [{ url: 'https://a.com', title: 'A' }])
    assert.equal(polls, 2, 'one running poll then one completed poll')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('tavily_research: a synchronous completion payload returns immediately', async () => {
  const { registered } = makeCtx({ enabled: true, keys: ['k1'] })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    if (String(url) === 'https://api.tavily.com/research') {
      return new Response(JSON.stringify({ status: 'completed', content: 'instant report' }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    throw new Error('unexpected url ' + url)
  }
  try {
    const tool = findTool(registered, 'tavily_research')
    const out = await tool.execute({ query: 'q' }, { signal: undefined })
    assert.equal(out.content, 'instant report')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('tavily_research: a failed task surfaces its error', async () => {
  const { registered } = makeCtx({ enabled: true, keys: ['k1'], researchPollMs: 1 })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u === 'https://api.tavily.com/research' && init.method === 'POST') {
      return new Response(JSON.stringify({ request_id: 'req-1', status: 'running' }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (u === 'https://api.tavily.com/research/req-1') {
      return new Response(JSON.stringify({ request_id: 'req-1', status: 'failed', error: 'timeout' }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    throw new Error('unexpected url ' + u)
  }
  try {
    const tool = findTool(registered, 'tavily_research')
    await assert.rejects(() => tool.execute({ query: 'q' }, { signal: undefined }), /task failed: timeout/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('tavily_research: a 404 status poll fails fast as unavailable', async () => {
  const { registered } = makeCtx({ enabled: true, keys: ['k1'], researchPollMs: 1 })
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u === 'https://api.tavily.com/research' && init.method === 'POST') {
      return new Response(JSON.stringify({ request_id: 'req-1', status: 'running' }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (u === 'https://api.tavily.com/research/req-1') {
      return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } })
    }
    throw new Error('unexpected url ' + u)
  }
  try {
    const tool = findTool(registered, 'tavily_research')
    await assert.rejects(() => tool.execute({ query: 'q' }, { signal: undefined }), /unavailable \(HTTP 404\)/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('tavily_search: a transient 5xx on one key rotates to the next', async () => {
  const { runtime, registered } = makeCtx({ enabled: true, keys: ['flaky', 'good'] })
  const originalFetch = globalThis.fetch
  const auths = []
  globalThis.fetch = async (_url, init) => {
    auths.push(init.headers.authorization)
    if (init.headers.authorization === 'Bearer flaky') return new Response('{}', { status: 503 })
    return new Response(JSON.stringify({ results: [{ url: 'https://a.com', title: 'A', content: 'snippet' }] }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const tool = findTool(registered, 'tavily_search')
    const out = await tool.execute({ query: 'q' }, { signal: undefined })
    assert.deepEqual(auths, ['Bearer flaky', 'Bearer good'])
    assert.equal(out.results[0].url, 'https://a.com')
    assert.equal(runtime.rotation, 0)
  } finally {
    globalThis.fetch = originalFetch
  }
})
