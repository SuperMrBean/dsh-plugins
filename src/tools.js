/**
 * Switch-aware Tavily model tools for dsh-tavily-switch.
 *
 * Registers `tavily_search`, `tavily_extract`, `tavily_map`, `tavily_crawl`,
 * and `tavily_research` as ordinary model tools. Unlike the `web_search`
 * provider (which swaps Tavily ↔ the built-in DeepSeek provider), these are
 * Tavily-specific capabilities: they only run while the switch is ON, and
 * throw a clear "Tavily is OFF" error otherwise — they never secretly dial
 * Tavily behind the switch.
 *
 * Keys resolve from the `TAVILY_API_KEYS` credential per call (falling back to
 * the warm `runtime.keys` cache); rotation is round-robin with failover past a
 * key that returns 401/429, sharing `runtime.rotation` with the search
 * provider so one exhausted key is skipped everywhere.
 */
import { defineTool } from '@deepseek-ai/dsh-tools'
import { resolveTavilyKeys } from './lib.js'
import { recordSearch } from './state.js'

const TAVILY_BASE_URL = 'https://api.tavily.com'
const USER_AGENT = 'dsh-tavily-switch/0.1.0'
const RAW_CONTENT_MAX = 4000
const RESEARCH_POLL_GET_TIMEOUT_MS = 30000

/* ---------------------------------------------------------------------------
 * Pure argument normalization, body builders, and response projections.
 * Exported so the test suite can exercise them without a live Tavily account.
 * ------------------------------------------------------------------------- */

function requiredUrlValue(input, name) {
  const value = typeof input === 'string' ? input.trim() : ''
  if (!URL.canParse(value)) throw new Error(`${name} must be an absolute URL`)
  const protocol = new URL(value).protocol
  if (protocol !== 'http:' && protocol !== 'https:') throw new Error(`${name} must use HTTP or HTTPS`)
  return value
}

function requiredUrl(args, name) {
  return requiredUrlValue(args[name], name)
}

function requiredUrls(args) {
  if (!Array.isArray(args.urls) || args.urls.length === 0) throw new Error('urls must contain at least one URL')
  return args.urls.map((value, index) => requiredUrlValue(value, `urls[${index}]`))
}

function optionalString(args, name) {
  if (args[name] === undefined) return undefined
  if (typeof args[name] !== 'string' || args[name].trim().length === 0) throw new Error(`${name} must be a non-empty string`)
  return args[name].trim()
}

function optionalStringList(args, name) {
  if (args[name] === undefined) return undefined
  if (!Array.isArray(args[name])) throw new Error(`${name} must be an array of non-empty strings`)
  return args[name].map((value, index) => {
    if (typeof value !== 'string' || value.trim().length === 0) throw new Error(`${name}[${index}] must be a non-empty string`)
    return value.trim()
  })
}

function optionalPositiveInt(args, name) {
  if (args[name] === undefined) return undefined
  if (!Number.isInteger(args[name]) || args[name] < 1) throw new Error(`${name} must be a positive integer`)
  return args[name]
}

function optionalBoolean(args, name) {
  if (args[name] === undefined) return undefined
  if (typeof args[name] !== 'boolean') throw new Error(`${name} must be a boolean`)
  return args[name]
}

function optionalEnum(args, name, allowed) {
  if (args[name] === undefined) return undefined
  if (typeof args[name] !== 'string' || !allowed.includes(args[name])) {
    throw new Error(`${name} must be one of ${allowed.join(', ')}`)
  }
  return args[name]
}

function include(body, key, value) {
  if (value !== undefined) body[key] = value
  return body
}

/** Normalize `tavily_extract` arguments. */
export function normalizeExtractArgs(args) {
  return {
    urls: requiredUrls(args),
    extractDepth: optionalEnum(args, 'extract_depth', ['basic', 'advanced']),
    includeImages: optionalBoolean(args, 'include_images'),
    format: optionalEnum(args, 'format', ['markdown', 'text']),
    includeFavicon: optionalBoolean(args, 'include_favicon'),
    query: optionalString(args, 'query'),
  }
}

/** Normalize `tavily_map` / `tavily_crawl` arguments. */
export function normalizeNavArgs(args, { crawl }) {
  const out = {
    crawl,
    url: requiredUrl(args, 'url'),
    instructions: optionalString(args, 'instructions'),
    maxDepth: optionalPositiveInt(args, 'max_depth'),
    maxBreadth: optionalPositiveInt(args, 'max_breadth'),
    limit: optionalPositiveInt(args, 'limit'),
    selectPaths: optionalStringList(args, 'select_paths'),
    selectDomains: optionalStringList(args, 'select_domains'),
    allowExternal: optionalBoolean(args, 'allow_external'),
  }
  if (crawl) {
    out.extractDepth = optionalEnum(args, 'extract_depth', ['basic', 'advanced'])
    out.format = optionalEnum(args, 'format', ['markdown', 'text'])
    out.includeFavicon = optionalBoolean(args, 'include_favicon')
    out.chunksPerSource = optionalPositiveInt(args, 'chunks_per_source')
  }
  return out
}

/** Normalize `tavily_research` arguments. */
export function normalizeResearchArgs(args) {
  const query = typeof args.query === 'string' ? args.query.trim() : ''
  if (query.length === 0) throw new Error('tavily_research: query must be a non-empty string')
  return {
    query,
    model: optionalEnum(args, 'model', ['mini', 'pro', 'auto']),
    citationFormat: optionalEnum(args, 'citation_format', ['numbered', 'mla', 'apa', 'chicago']),
  }
}

export function buildExtractBody(input) {
  const body = { urls: input.urls }
  include(body, 'extract_depth', input.extractDepth)
  include(body, 'include_images', input.includeImages)
  include(body, 'format', input.format)
  include(body, 'include_favicon', input.includeFavicon)
  include(body, 'query', input.query)
  return body
}

export function buildNavBody(input) {
  const body = { url: input.url }
  include(body, 'instructions', input.instructions)
  include(body, 'max_depth', input.maxDepth)
  include(body, 'max_breadth', input.maxBreadth)
  include(body, 'limit', input.limit)
  include(body, 'select_paths', input.selectPaths)
  include(body, 'select_domains', input.selectDomains)
  include(body, 'allow_external', input.allowExternal)
  if (input.crawl) {
    include(body, 'extract_depth', input.extractDepth)
    include(body, 'format', input.format)
    include(body, 'include_favicon', input.includeFavicon)
    // Tavily only honours chunks_per_source when instructions is also present.
    if (input.instructions !== undefined) include(body, 'chunks_per_source', input.chunksPerSource)
  }
  return body
}

/** Build the `POST /research` body; `query` maps to the API's `input` field. */
export function buildResearchBody(input) {
  const body = { input: input.query }
  include(body, 'model', input.model)
  include(body, 'citation_format', input.citationFormat)
  return body
}

function truncateRaw(content) {
  return content.length > RAW_CONTENT_MAX ? content.slice(0, RAW_CONTENT_MAX) + '…' : content
}

function projectPage(result) {
  if (result === null || typeof result !== 'object' || typeof result.url !== 'string' || result.url.length === 0) return undefined
  return {
    url: result.url,
    ...(typeof result.raw_content === 'string' ? { rawContent: truncateRaw(result.raw_content) } : {}),
    ...(Array.isArray(result.images) ? { images: result.images.filter((image) => typeof image === 'string') } : {}),
    ...(typeof result.favicon === 'string' ? { favicon: result.favicon } : {}),
  }
}

function projectPages(response) {
  return Array.isArray(response?.results) ? response.results.flatMap((result) => {
    const page = projectPage(result)
    return page === undefined ? [] : [page]
  }) : []
}

function projectFailures(response) {
  return Array.isArray(response?.failed_results) ? response.failed_results.flatMap((result) => {
    if (result === null || typeof result !== 'object') return []
    const value = {
      ...(typeof result.url === 'string' ? { url: result.url } : {}),
      ...(typeof result.error === 'string' ? { error: result.error } : {}),
    }
    return Object.keys(value).length === 0 ? [] : [value]
  }) : []
}

function projectUrls(response) {
  return Array.isArray(response?.results)
    ? response.results.flatMap((result) => typeof result === 'string' ? [result] : (typeof result?.url === 'string' ? [result.url] : []))
    : []
}

function responseTime(response) {
  return typeof response?.response_time === 'number' ? response.response_time : undefined
}

/** Project a `tavily_extract` response. */
export function projectExtract(response) {
  const out = { results: projectPages(response), failedResults: projectFailures(response) }
  const rt = responseTime(response)
  if (rt !== undefined) out.responseTime = rt
  return out
}

/** Project a `tavily_map` response. */
export function projectMap(response) {
  const out = { urls: projectUrls(response) }
  if (typeof response?.base_url === 'string') out.baseUrl = response.base_url
  const rt = responseTime(response)
  if (rt !== undefined) out.responseTime = rt
  return out
}

/** Project a `tavily_crawl` response. */
export function projectCrawl(response) {
  const out = { results: projectPages(response) }
  if (typeof response?.base_url === 'string') out.baseUrl = response.base_url
  const rt = responseTime(response)
  if (rt !== undefined) out.responseTime = rt
  return out
}

/** Project a completed `tavily_research` response. */
export function projectResearch(response) {
  const out = {}
  if (typeof response?.request_id === 'string') out.requestId = response.request_id
  if (typeof response?.status === 'string') out.status = response.status
  if (typeof response?.model === 'string') out.model = response.model
  if (typeof response?.content === 'string' && response.content.length > 0) out.content = response.content
  if (typeof response?.answer === 'string' && response.answer.length > 0) out.content = out.content ?? response.answer
  if (Array.isArray(response?.sources)) {
    out.sources = response.sources.flatMap((source) => {
      if (source === null || typeof source !== 'object') return []
      if (typeof source.url !== 'string' || source.url.length === 0) return []
      return [{
        url: source.url,
        ...(typeof source.title === 'string' && source.title.length > 0 ? { title: source.title } : {}),
        ...(typeof source.content === 'string' && source.content.length > 0 ? { content: source.content } : {}),
      }]
    })
  }
  return out
}

/* ---------------------------------------------------------------------------
 * Runtime helpers (switch gate, key resolution, rotation, HTTP).
 * ------------------------------------------------------------------------- */

/** Resolve the configured key list (list-first, primary fallback); caches on `runtime`. */
async function resolveKeys(ctx, runtime) {
  const credentials = ctx.credentials ?? ctx.get?.('credentials')
  if (credentials === undefined) return runtime.keys
  return resolveTavilyKeys(credentials, runtime, ctx.logger)
}

/** Combine a caller signal with a hard timeout; returns a disposer. */
function combineSignals(signal, ms) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  const onAbort = () => controller.abort()
  if (signal !== undefined && signal !== null) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  return {
    signal: controller.signal,
    dispose() {
      clearTimeout(timer)
      if (signal !== undefined && signal !== null) signal.removeEventListener('abort', onAbort)
    },
  }
}

/** POST to `https://api.tavily.com/<operation>`; returns a normalized outcome. */
async function callOperation(operation, body, key, timeoutMs, signal) {
  const combined = combineSignals(signal, timeoutMs)
  try {
    const response = await fetch(`${TAVILY_BASE_URL}/${operation}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: 'Bearer ' + key,
        'user-agent': USER_AGENT,
      },
      body: JSON.stringify(body),
      signal: combined.signal,
    })
    // 401/429 = invalid/exhausted key, 5xx = transient upstream error — both
    // are worth retrying on the next key; other 4xx abort immediately.
    if (response.status === 401 || response.status === 429 || response.status >= 500) {
      return { kind: 'retryable', statusCode: response.status }
    }
    if (!response.ok) {
      let message = 'HTTP ' + response.status
      try {
        const parsed = await response.json()
        if (parsed !== null && typeof parsed === 'object') {
          if (typeof parsed.error === 'string') message = parsed.error
          else if (parsed.error !== null && typeof parsed.error === 'object' && typeof parsed.error.message === 'string') message = parsed.error.message
        }
      } catch {
        /* keep the status message */
      }
      throw new Error(`tavily_${operation}: ${message}`)
    }
    return { kind: 'ok', statusCode: response.status, json: await response.json() }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`tavily_${operation}: request timed out or was aborted`)
    }
    throw error
  } finally {
    combined.dispose()
  }
}

/** GET a research status URL with one key; returns a normalized outcome. */
async function callGet(url, key, timeoutMs, signal) {
  const combined = combineSignals(signal, timeoutMs)
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        authorization: 'Bearer ' + key,
        'user-agent': USER_AGENT,
      },
      signal: combined.signal,
    })
    // 401/429 = invalid/exhausted key, 5xx = transient — both retryable on the
    // next key; any other non-2xx (e.g. 404 = task gone) is a hard error.
    if (response.status === 401 || response.status === 429 || response.status >= 500) {
      return { kind: 'retryable', statusCode: response.status }
    }
    if (!response.ok) {
      return { kind: 'error', statusCode: response.status }
    }
    return { kind: 'ok', statusCode: response.status, json: await response.json() }
  } finally {
    combined.dispose()
  }
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal !== undefined && signal !== null && signal.aborted) {
      reject(new Error('aborted'))
      return
    }
    const timer = setTimeout(() => { cleanup(); resolve() }, ms)
    const onAbort = () => { clearTimeout(timer); cleanup(); reject(new Error('aborted')) }
    const cleanup = () => { if (signal !== undefined && signal !== null) signal.removeEventListener('abort', onAbort) }
    if (signal !== undefined && signal !== null) {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

/** The switch-off error, shared by every Tavily tool. */
function offError(operation) {
  return new Error(`tavily_${operation}: Tavily is OFF. Turn on the Tavily switch (the pill by the input box, or the Plugins-page card) to use this tool. Search via web_search still works and falls back to the built-in DeepSeek search while Tavily is OFF.`)
}

/**
 * Gate on the switch, then run `body` through the rotation/failover loop.
 * Returns the response JSON. 401/429 from one key advances to the next key.
 */
async function requestWithRotation(ctx, runtime, operation, body, timeoutMs, signal) {
  if (!runtime.enabled) throw offError(operation)
  const keys = await resolveKeys(ctx, runtime)
  if (keys.length === 0) {
    throw new Error(`tavily_${operation}: no Tavily API key is configured — set TAVILY_API_KEYS (comma-separated) or TAVILY_API_KEY via the Tavily Search card or ~/.dsh/.credentials.yaml`)
  }
  const attempts = keys.length
  const start = runtime.rotation
  let lastStatus = 0
  for (let attempt = 0; attempt < attempts; attempt++) {
    const index = (start + attempt) % keys.length
    const key = keys[index]
    const started = Date.now()
    const outcome = await callOperation(operation, body, key, timeoutMs, signal)
    if (outcome.kind === 'ok') {
      runtime.rotation = (index + 1) % keys.length
      recordSearch(runtime, 'tavily', 'tool')
      ctx.logger?.info?.('tavily_%s: ok %j', operation, { status: outcome.statusCode, ms: Date.now() - started, keys: keys.length })
      return outcome.json
    }
    lastStatus = outcome.statusCode
    ctx.logger?.info?.('tavily_%s: key %d/%d returned HTTP %d, rotating', operation, index + 1, keys.length, outcome.statusCode)
  }
  throw new Error(`tavily_${operation}: all ${attempts} configured key(s) failed (last HTTP ${lastStatus})`)
}

/**
 * Create a Tavily research task, then poll its status until it completes,
 * fails, or the budget expires. Returns the completed research payload.
 */
async function runResearch(ctx, runtime, body, timeoutMs, signal) {
  const created = await requestWithRotation(ctx, runtime, 'research', body, timeoutMs, signal)
  const requestId = typeof created.request_id === 'string' && created.request_id.length > 0 ? created.request_id : undefined
  if (requestId === undefined) {
    // A synchronous (already-completed) response carries `content` directly.
    if (typeof created.content === 'string' || typeof created.answer === 'string') return projectResearch(created)
    throw new Error('tavily_research: response missing request_id')
  }

  const keys = await resolveKeys(ctx, runtime)
  if (keys.length === 0) throw new Error('tavily_research: no Tavily API key is configured')
  const deadline = Date.now() + timeoutMs
  const pollMs = Number.isFinite(runtime.researchPollMs) && runtime.researchPollMs > 0 ? runtime.researchPollMs : 3000
  let last
  while (Date.now() < deadline) {
    await sleep(pollMs, signal)
    let statusOutcome
    let lastError = 0
    for (let attempt = 0; attempt < keys.length; attempt++) {
      const index = (runtime.rotation + attempt) % keys.length
      const outcome = await callGet(`${TAVILY_BASE_URL}/research/${requestId}`, keys[index], RESEARCH_POLL_GET_TIMEOUT_MS, signal)
      if (outcome.kind === 'ok') { statusOutcome = outcome; runtime.rotation = (index + 1) % keys.length; break }
      if (outcome.kind === 'error') lastError = outcome.statusCode
    }
    if (statusOutcome === undefined) {
      if (lastError > 0) throw new Error(`tavily_research: research task ${requestId} is unavailable (HTTP ${lastError})`)
      throw new Error('tavily_research: failed to read research status (all keys rejected)')
    }
    last = statusOutcome.json
    if (last?.status === 'completed') return projectResearch(last)
    if (last?.status === 'failed') {
      const detail = typeof last.error === 'string' ? last.error : (typeof last.message === 'string' ? last.message : '')
      throw new Error(`tavily_research: task failed${detail.length > 0 ? ': ' + detail : ''}`)
    }
  }
  throw new Error(`tavily_research: timed out waiting for research task ${requestId}`)
}

/* ---------------------------------------------------------------------------
 * Tool registration.
 * ------------------------------------------------------------------------- */

function renderJson(_args, value) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
}

const PAGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    url: { type: 'string', required: true },
    rawContent: { type: 'string' },
    images: { type: 'array', items: { type: 'string' } },
    favicon: { type: 'string' },
  },
}

const NAVIGATION_PARAMETERS = {
  url: { type: 'string', required: true, description: 'The HTTP(S) URL to map or crawl.' },
  instructions: { type: 'string', description: 'Natural-language guidance for which pages to include.' },
  max_depth: { type: 'number', description: 'Maximum link depth to explore.' },
  max_breadth: { type: 'number', description: 'Maximum links to follow from one page.' },
  limit: { type: 'number', description: 'Maximum pages to process.' },
  select_paths: { type: 'array', items: { type: 'string' }, description: 'URL path regular expressions to include.' },
  select_domains: { type: 'array', items: { type: 'string' }, description: 'Domain regular expressions to include.' },
  allow_external: { type: 'boolean', description: 'Whether to include external links.' },
}

/**
 * Register the five switch-aware Tavily tools and return one disposer that
 * unregisters them all (plus the prompt section). The tools are ALWAYS
 * registered; the switch is enforced at execution time, so the model sees a
 * clear "Tavily is OFF" error rather than a silent direct call.
 */
export function installTavilyTools(ctx, runtime) {
  const disposers = []
  const register = (definition) => disposers.push(ctx.tools.register(definition))

  register(defineTool({
    name: 'tavily_search',
    description: 'Search the web through the Tavily API. Requires the Tavily switch to be ON; throws otherwise. Returns ranked results with titles, URLs, snippets, relevance scores, and an optional generated answer. Supports basic/advanced depth, news topic with a freshness window, and domain allow/deny filters.',
    parameters: {
      query: { type: 'string', required: true, description: 'The search query.' },
      max_results: { type: 'number', description: 'Number of results to return, 1-20 (default 5).' },
      search_depth: { type: 'string', enum: ['basic', 'advanced'], description: 'basic is faster and cheaper; advanced returns deeper analysis (default basic).' },
      topic: { type: 'string', enum: ['general', 'news'], description: 'Search scope: general web or news (default general).' },
      days: { type: 'number', description: 'News freshness window in days; only applies when topic is news.' },
      include_answer: { type: 'boolean', description: 'Ask Tavily to generate a concise answer to the query (default false).' },
      include_raw_content: { type: 'boolean', description: 'Include raw page content for each result (default false).' },
      include_domains: { type: 'array', items: { type: 'string' }, description: 'Only search within these domains.' },
      exclude_domains: { type: 'array', items: { type: 'string' }, description: 'Exclude these domains from results.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          answer: { type: 'string' },
          results: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                url: { type: 'string', required: true },
                title: { type: 'string' },
                content: { type: 'string' },
                score: { type: 'number' },
                publishedAt: { type: 'string' },
                rawContent: { type: 'string' },
              },
            },
          },
        },
      },
      render: renderJson,
    },
    timeoutMs: 30000,
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const input = normalizeSearchArgs(args)
      const json = await requestWithRotation(ctx, runtime, 'search', buildSearchBody(input), 30000, exec.signal)
      return projectSearch(json)
    },
  }))

  register(defineTool({
    name: 'tavily_extract',
    description: 'Extract complete content from one or more HTTP(S) URLs through Tavily. Requires the Tavily switch to be ON; throws otherwise. Use it to retrieve pages directly when a URL is known.',
    parameters: {
      urls: { type: 'array', required: true, items: { type: 'string' }, description: 'HTTP(S) URLs to extract.' },
      extract_depth: { type: 'string', enum: ['basic', 'advanced'], description: 'Extraction depth. Advanced retrieves more page structure.' },
      include_images: { type: 'boolean', description: 'Include extracted image URLs.' },
      format: { type: 'string', enum: ['markdown', 'text'], description: 'Content format.' },
      include_favicon: { type: 'boolean', description: 'Include favicon URLs when Tavily provides them.' },
      query: { type: 'string', description: 'Optional intent used to rank extracted chunks by relevance.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          results: { type: 'array', required: true, items: PAGE_SCHEMA },
          failedResults: {
            type: 'array',
            required: true,
            items: { type: 'object', additionalProperties: false, properties: { url: { type: 'string' }, error: { type: 'string' } } },
          },
          responseTime: { type: 'number' },
        },
      },
      render: renderJson,
    },
    timeoutMs: 60000,
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const json = await requestWithRotation(ctx, runtime, 'extract', buildExtractBody(normalizeExtractArgs(args)), 60000, exec.signal)
      return projectExtract(json)
    },
  }))

  register(defineTool({
    name: 'tavily_map',
    description: 'Discover URLs in a website through Tavily without extracting their page content. Requires the Tavily switch to be ON; throws otherwise.',
    parameters: NAVIGATION_PARAMETERS,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          baseUrl: { type: 'string' },
          urls: { type: 'array', required: true, items: { type: 'string' } },
          responseTime: { type: 'number' },
        },
      },
      render: renderJson,
    },
    timeoutMs: 60000,
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const json = await requestWithRotation(ctx, runtime, 'map', buildNavBody(normalizeNavArgs(args, { crawl: false })), 60000, exec.signal)
      return projectMap(json)
    },
  }))

  register(defineTool({
    name: 'tavily_crawl',
    description: 'Crawl a website through Tavily and return the complete extracted content of discovered pages. Requires the Tavily switch to be ON; throws otherwise.',
    parameters: {
      ...NAVIGATION_PARAMETERS,
      extract_depth: { type: 'string', enum: ['basic', 'advanced'], description: 'Extraction depth for each crawled page.' },
      format: { type: 'string', enum: ['markdown', 'text'], description: 'Content format for each crawled page.' },
      include_favicon: { type: 'boolean', description: 'Include favicon URLs when Tavily provides them.' },
      chunks_per_source: { type: 'number', description: 'Maximum extracted chunks returned per crawled source.' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          baseUrl: { type: 'string' },
          results: { type: 'array', required: true, items: PAGE_SCHEMA },
          responseTime: { type: 'number' },
        },
      },
      render: renderJson,
    },
    timeoutMs: 120000,
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      const json = await requestWithRotation(ctx, runtime, 'crawl', buildNavBody(normalizeNavArgs(args, { crawl: true })), 120000, exec.signal)
      return projectCrawl(json)
    },
  }))

  register(defineTool({
    name: 'tavily_research',
    description: 'Run a deep, multi-step research task through Tavily Research and return the completed report. Requires the Tavily switch to be ON; throws otherwise. Best for complex questions that span multiple subtopics; the report can take a minute or more.',
    parameters: {
      query: { type: 'string', required: true, description: 'The research task or question to investigate.' },
      model: { type: 'string', enum: ['mini', 'pro', 'auto'], description: 'Research agent model: mini (targeted), pro (comprehensive), or auto (default).' },
      citation_format: { type: 'string', enum: ['numbered', 'mla', 'apa', 'chicago'], description: 'Citation format for the report (default numbered).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          requestId: { type: 'string' },
          status: { type: 'string' },
          model: { type: 'string' },
          content: { type: 'string' },
          sources: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: { url: { type: 'string', required: true }, title: { type: 'string' }, content: { type: 'string' } },
            },
          },
        },
      },
      render: renderJson,
    },
    timeoutMs: 300000,
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      return runResearch(ctx, runtime, buildResearchBody(normalizeResearchArgs(args)), 300000, exec.signal)
    },
  }))

  const systemPrompt = ctx.get?.('systemPrompt')
  if (systemPrompt !== undefined) {
    disposers.push(systemPrompt.section({
      name: 'tool:tavily_direct',
      order: 112,
      text: 'Use tavily_search for advanced Tavily-powered web search (result count, depth, news topic, domain filters, generated answer), tavily_extract to pull full content of known URLs, tavily_map to discover a site\'s links, tavily_crawl to capture a whole site, and tavily_research for deep multi-step reports. Every one of these tools requires the Tavily switch to be ON and throws a clear error when it is OFF; the built-in web_search tool is always available and falls back to the official search while Tavily is OFF.',
    }))
  }

  return function disposeTavilyTools() {
    while (disposers.length > 0) {
      const dispose = disposers.pop()
      try {
        dispose()
      } catch (error) {
        ctx.logger?.warn?.('tavily tool: teardown failed: %s', error instanceof Error ? error.message : String(error))
      }
    }
  }
}

/* ---------------------------------------------------------------------------
 * Search-specific normalization/projection (the `tavily_search` tool only).
 * ------------------------------------------------------------------------- */

export function normalizeSearchArgs(args) {
  const query = typeof args.query === 'string' ? args.query.trim() : ''
  if (query.length === 0) throw new Error('tavily_search: query must be a non-empty string')
  const clamp = (value, min, max, fallback) => {
    const n = Number(value)
    if (!Number.isFinite(n)) return fallback
    return Math.min(max, Math.max(min, Math.round(n)))
  }
  return {
    query,
    maxResults: clamp(args.max_results, 1, 20, 5),
    searchDepth: args.search_depth === 'advanced' ? 'advanced' : 'basic',
    topic: args.topic === 'news' ? 'news' : 'general',
    days: args.days === undefined ? undefined : clamp(args.days, 1, 30, undefined),
    includeAnswer: args.include_answer === true,
    includeRawContent: args.include_raw_content === true,
    includeDomains: Array.isArray(args.include_domains) ? args.include_domains.filter((d) => typeof d === 'string' && d.length > 0) : [],
    excludeDomains: Array.isArray(args.exclude_domains) ? args.exclude_domains.filter((d) => typeof d === 'string' && d.length > 0) : [],
  }
}

export function buildSearchBody(input) {
  const body = {
    query: input.query,
    max_results: input.maxResults,
    search_depth: input.searchDepth,
  }
  if (input.topic === 'news') {
    body.topic = 'news'
    if (input.days !== undefined) body.days = input.days
  }
  if (input.includeAnswer) body.include_answer = true
  if (input.includeRawContent) body.include_raw_content = true
  if (input.includeDomains.length > 0) body.include_domains = input.includeDomains
  if (input.excludeDomains.length > 0) body.exclude_domains = input.excludeDomains
  return body
}

export function projectSearch(json) {
  const results = Array.isArray(json.results) ? json.results : []
  const mapped = results.flatMap((r) => {
    if (r === null || typeof r !== 'object') return []
    if (typeof r.url !== 'string' || r.url.length === 0) return []
    const item = { url: r.url }
    if (typeof r.title === 'string' && r.title.length > 0) item.title = r.title
    if (typeof r.content === 'string' && r.content.length > 0) item.content = r.content
    if (typeof r.score === 'number') item.score = r.score
    if (typeof r.published_date === 'string' && r.published_date.length > 0) item.publishedAt = r.published_date
    if (typeof r.raw_content === 'string' && r.raw_content.length > 0) item.rawContent = truncateRaw(r.raw_content)
    return [item]
  })
  const value = { results: mapped }
  if (typeof json.answer === 'string' && json.answer.length > 0) value.answer = json.answer
  return value
}
