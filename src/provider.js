/**
 * Search provider half of dsh-tavily-switch.
 *
 * Registers ONE search provider (id `tavily`) on the web capability seam
 * (`ctx.web`). The bundle patch pins `web.searchProvider: tavily`, so the
 * built-in `web_search` tool routes here whenever this bundle is enabled.
 *
 * The provider itself carries the switch:
 *   - ON  → searches Tavily across every configured key, rotating past a key
 *           whose quota is exhausted or that returns 401/429.
 *   - OFF → delegates to the built-in DeepSeek provider (`deepseek-official`),
 *           so `web_search` behaves exactly like the stock harness.
 */
import { OFFICIAL_PROVIDER_ID, TAVILY_PROVIDER_ID, resolveTavilyKeys } from './lib.js'
import { recordSearch } from './state.js'

const TAVILY_BASE_URL = 'https://api.tavily.com'
const SEARCH_TIMEOUT_MS = 30000
const USER_AGENT = 'dsh-tavily-switch/0.1.0'

/** Resolve the built-in DeepSeek provider lazily from the seam's registry. */
function officialProvider(ctx) {
  const web = ctx.web ?? ctx.get?.('web')
  const map = web?.searchProviders
  if (map === undefined || typeof map.get !== 'function') return undefined
  return map.get(OFFICIAL_PROVIDER_ID)
}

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

/** POST one search to Tavily; returns a normalized outcome. */
async function callSearch(key, query, maxResults, signal) {
  const combined = combineSignals(signal, SEARCH_TIMEOUT_MS)
  try {
    const response = await fetch(`${TAVILY_BASE_URL}/search`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: 'Bearer ' + key,
        'user-agent': USER_AGENT,
      },
      body: JSON.stringify({
        query,
        max_results: maxResults ?? 5,
        search_depth: 'basic',
      }),
      signal: combined.signal,
    })
    // 401/429 = invalid/exhausted key, 5xx = transient — both retryable on the
    // next key; any other 4xx aborts immediately.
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
      throw new Error(`tavily search: ${message}`)
    }
    return { kind: 'ok', statusCode: response.status, json: await response.json() }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('tavily search: request timed out or was aborted')
    }
    throw error
  } finally {
    combined.dispose()
  }
}

/** Project a Tavily search response into the seam's `WebSearchResult` shape. */
export function projectSearch(json) {
  const results = Array.isArray(json.results) ? json.results : []
  const sources = results.flatMap((r) => {
    if (r === null || typeof r !== 'object') return []
    const url = typeof r.url === 'string' ? r.url : ''
    if (url.length === 0) return []
    return [{
      url,
      ...(typeof r.title === 'string' && r.title.length > 0 ? { title: r.title } : {}),
      ...(typeof r.content === 'string' && r.content.length > 0 ? { snippet: r.content } : {}),
      ...(typeof r.published_date === 'string' && r.published_date.length > 0 ? { publishedAt: r.published_date } : {}),
    }]
  })
  const out = { sources, truncated: false }
  if (typeof json.answer === 'string' && json.answer.length > 0) out.content = json.answer
  return out
}

/** Run one search through the Tavily keys with quota-aware failover. */
async function tavilySearch(ctx, runtime, request, signal) {
  const keys = await resolveKeys(ctx, runtime)
  if (keys.length === 0) {
    throw new Error('tavily search: no Tavily API key is configured — set TAVILY_API_KEYS (comma-separated) or TAVILY_API_KEY via the Tavily Search card or ~/.dsh/.credentials.yaml')
  }
  const attempts = keys.length
  const start = runtime.rotation
  let lastStatus = 0
  for (let attempt = 0; attempt < attempts; attempt++) {
    const index = (start + attempt) % keys.length
    const key = keys[index]
    const started = Date.now()
    const outcome = await callSearch(key, request.query, request.maxResults, signal)
    if (outcome.kind === 'ok') {
      runtime.rotation = (index + 1) % keys.length
      ctx.logger?.info?.('tavily search: ok %j', {
        results: Array.isArray(outcome.json.results) ? outcome.json.results.length : 0,
        status: outcome.statusCode,
        ms: Date.now() - started,
        keys: keys.length,
      })
      return projectSearch(outcome.json)
    }
    lastStatus = outcome.statusCode
    ctx.logger?.info?.('tavily search: key %d/%d returned HTTP %d, rotating', index + 1, keys.length, outcome.statusCode)
  }
  throw new Error(`tavily search: all ${attempts} configured key(s) failed (last HTTP ${lastStatus})`)
}

/**
 * Register the switching search provider on `ctx.web` and return its disposer.
 * `runtime` carries the switch state and the warm key cache.
 */
export function installSearchProvider(ctx, runtime) {
  runtime.rotation = runtime.rotation ?? 0

  const provider = {
    id: TAVILY_PROVIDER_ID,
    // Cheap, synchronous usability check — no network, no credential I/O.
    available() {
      if (runtime.enabled) return runtime.keys.length > 0
      const official = officialProvider(ctx)
      return official !== undefined && official.available()
    },
    async search(request, signal) {
      if (runtime.enabled) {
        const result = await tavilySearch(ctx, runtime, request, signal)
        recordSearch(runtime, 'tavily', 'provider')
        return result
      }
      const official = officialProvider(ctx)
      if (official === undefined || !official.available()) {
        throw new Error('tavily search is off, but the built-in DeepSeek search provider is unavailable')
      }
      const result = await official.search(request, signal)
      recordSearch(runtime, 'official', 'provider')
      return result
    },
  }

  const dispose = ctx.web.registerSearchProvider(provider)

  // Warm the key cache so `available()` is correct before the first search.
  resolveKeys(ctx, runtime).catch((error) => {
    ctx.logger?.warn?.('tavily search: initial key warm-up failed: %s', error instanceof Error ? error.message : String(error))
  })

  return dispose
}
