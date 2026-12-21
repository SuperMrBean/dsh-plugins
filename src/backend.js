/**
 * Routes half of dsh-tavily-switch: the switch position, key management, and
 * the Tavily usage dashboard on the harness webServer
 * (`/api/tavily-manager`, `/api/tavily-usage`). Key material is read from and
 * written to the credentials service only; the state file stores no secrets.
 */
import {
  TAVILY_KEYS_REF,
  TAVILY_PRIMARY_REF,
  isValidStrategy,
  maskValue,
  orderKeys,
  parseKeyList,
} from './lib.js'
import { stampSavedAt, writeState } from './state.js'

const USAGE_TTL_MS = 60000

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      try {
        resolve(text.length > 0 ? JSON.parse(text) : {})
      } catch {
        reject(new Error('invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

/** Resolve one credential ref to its string value, or `null` when absent. */
async function resolveRef(credentials, ref) {
  try {
    const hit = await credentials.resolve(ref)
    return hit !== undefined && hit !== null && typeof hit.value === 'string' ? hit.value : null
  } catch {
    return null
  }
}

/** Whether a ref can be written here (assume writable when the service can't say). */
async function refWritable(credentials, ref) {
  try {
    const info = await credentials.describe(ref)
    return info === undefined || info === null || info.writable !== false
  } catch {
    return true
  }
}

function dedupe(values) {
  const out = []
  const seen = new Set()
  for (const key of values) {
    if (!seen.has(key)) {
      seen.add(key)
      out.push(key)
    }
  }
  return out
}

/**
 * Keep the derived primary in step with the list, best effort. The tools read
 * `TAVILY_API_KEYS`, so a primary the environment owns must never fail the request.
 */
async function syncPrimary(credentials, value) {
  if (!(await refWritable(credentials, TAVILY_PRIMARY_REF))) return false
  try {
    if (value === null) await credentials.unset(TAVILY_PRIMARY_REF)
    else await credentials.set(TAVILY_PRIMARY_REF, value)
    return true
  } catch {
    return false
  }
}

/**
 * The managed key list and where it came from. `TAVILY_API_KEYS` is
 * authoritative; `TAVILY_API_KEY` is a fallback only for a deployment that sets
 * nothing else (the two are never unioned).
 */
async function collectStoredKeys(credentials, runtime) {
  const fromList = parseKeyList(await resolveRef(credentials, TAVILY_KEYS_REF) ?? '')
  if (fromList.length > 0) {
    runtime.keys = dedupe([...fromList])
    return { values: runtime.keys, source: 'list' }
  }
  const fromPrimary = parseKeyList(await resolveRef(credentials, TAVILY_PRIMARY_REF) ?? '')
  runtime.keys = dedupe([...fromPrimary])
  return { values: runtime.keys, source: fromPrimary.length > 0 ? 'primary' : 'list' }
}

/** Combine a caller signal with a hard timeout; the caller owns `dispose()`. */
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

/**
 * Fetch one key's usage details. `fresh` bypasses the read cache (the write is
 * still recorded) so the pill's hover readout can be genuinely live, and
 * `signal` lets a cancelled hover abort the outbound call — this endpoint is
 * rate limited, so a dropped client must not still spend a request.
 */
async function fetchUsageDetailsFor(runtime, key, fresh = false, signal) {
  const cached = runtime.usageCache.get(key)
  if (!fresh && cached !== undefined && Date.now() - cached.at < USAGE_TTL_MS) return cached.details
  const combined = combineSignals(signal, 15000)
  try {
    const response = await fetch('https://api.tavily.com/usage', {
      headers: { authorization: 'Bearer ' + key, accept: 'application/json' },
      signal: combined.signal,
    })
    if (!response.ok) return null
    const json = await response.json()
    const account = json !== null && typeof json === 'object' && json.account !== null ? json.account : undefined
    const keyUsage = json !== null && typeof json === 'object' && json.key !== null ? json.key : undefined
    const num = (value) => (typeof value === 'number' ? value : null)
    const pick = (name) => {
      const fromAccount = account !== undefined ? num(account[name]) : null
      return fromAccount !== null ? fromAccount : (keyUsage !== undefined ? num(keyUsage[name]) : null)
    }
    const usage = pick('usage')
    const planUsage = pick('plan_usage')
    const planLimit = pick('plan_limit') !== null
      ? pick('plan_limit')
      : (keyUsage !== undefined ? (num(keyUsage.limit) !== null ? num(keyUsage.limit) : num(keyUsage.plan_limit)) : null)
    // The account object calls the plan `current_plan`; older payloads used `plan`.
    const currentPlan = account !== undefined && typeof account.current_plan === 'string' && account.current_plan.length > 0
      ? account.current_plan
      : (account !== undefined && typeof account.plan === 'string'
        ? account.plan
        : (keyUsage !== undefined && typeof keyUsage.plan === 'string' ? keyUsage.plan : null))
    // Tavily reports usage per capability; surfacing it lets the readout be
    // reconciled against the console's own breakdown.
    const breakdown = {
      search: pick('search_usage'),
      extract: pick('extract_usage'),
      crawl: pick('crawl_usage'),
      map: pick('map_usage'),
      research: pick('research_usage'),
      paygo: pick('paygo_usage'),
    }
    if (usage === null && planUsage === null) return null
    const details = { usage, planUsage, planLimit, currentPlan, breakdown }
    runtime.usageCache.set(key, { at: Date.now(), details })
    return details
  } catch {
    // Aborted (client gone or timed out) or otherwise failed: no cache write.
    return null
  } finally {
    combined.dispose()
  }
}

async function fetchUsageFor(runtime, key) {
  const details = await fetchUsageDetailsFor(runtime, key)
  if (details === null) return null
  if (details.planLimit !== null && details.planLimit > 0 && details.planUsage !== null) {
    return (details.planUsage / details.planLimit) * 100
  }
  return details.usage !== null ? details.usage : details.planUsage
}

async function buildManagerPayload(credentials, runtime, keys, source) {
  const primaryMasked = keys.length > 0 ? maskValue(keys[0]) : null
  const display = keys.map((value) => {
    const masked = maskValue(value)
    return { masked, savedAt: runtime.keySavedAt[masked] !== undefined ? runtime.keySavedAt[masked] : null }
  }).sort((a, b) => {
    if (a.savedAt === b.savedAt) return 0
    if (a.savedAt === null) return 1
    if (b.savedAt === null) return -1
    return a.savedAt < b.savedAt ? -1 : 1
  })
  const keysWritable = credentials === undefined ? true : await refWritable(credentials, TAVILY_KEYS_REF)
  const primaryWritable = credentials === undefined ? true : await refWritable(credentials, TAVILY_PRIMARY_REF)
  const removable = source === 'list' ? keysWritable : primaryWritable
  return {
    enabled: runtime.enabled,
    keys: display.map((entry) => ({
      masked: entry.masked,
      savedAt: entry.savedAt,
      primary: entry.masked === primaryMasked,
      removable,
    })),
    strategy: runtime.strategy,
    source,
    writable: { keys: keysWritable, primary: primaryWritable },
    // Live proof of which backend actually served each search. The Tavily
    // usage endpoint is an account quota on Tavily's own schedule, so it can
    // not show per-search activity — this can.
    activity: runtime.activity ?? null,
  }
}

/** Persist the switch/strategy/save-dates out of the runtime. */
function persistRuntime(runtime) {
  writeState({ enabled: runtime.enabled, strategy: runtime.strategy, keySavedAt: runtime.keySavedAt })
}

export function installBackend(ctx, runtime) {
  const credentials = ctx.credentials ?? ctx.get('credentials')

  const send = (res, status, payload) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    res.end(JSON.stringify(payload))
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/tavily-usage',
    handler: async (req, res) => {
      if (credentials === undefined) return send(res, 500, { ok: false, error: 'credentials service unavailable' })
      // The pill fetches usage on hover only. If the pointer leaves mid-flight
      // the browser drops the connection, so abort the outbound Tavily reads as
      // well: this endpoint is rate limited and a cancelled hover must not
      // still spend a call.
      const controller = new AbortController()
      const onClose = () => controller.abort()
      if (typeof res.on === 'function') res.on('close', onClose)
      try {
        // `?fresh=1` bypasses the 60s read cache so the pill's hover readout is live.
        const fresh = new URL(req.url || '/', 'http://x').searchParams.get('fresh') === '1'
        const { values: keys } = await collectStoredKeys(credentials, runtime)
        if (keys.length === 0) return send(res, 200, { ok: false, error: 'no Tavily API key configured' })
        const orderedKeys = keys.slice().sort((a, b) => {
          const am = runtime.keySavedAt[maskValue(a)] !== undefined ? runtime.keySavedAt[maskValue(a)] : null
          const bm = runtime.keySavedAt[maskValue(b)] !== undefined ? runtime.keySavedAt[maskValue(b)] : null
          if (am === bm) return 0
          if (am === null) return 1
          if (bm === null) return -1
          return am < bm ? -1 : 1
        })
        const perKey = []
        for (const key of orderedKeys) {
          try {
            const usage = await fetchUsageDetailsFor(runtime, key, fresh, controller.signal)
            perKey.push(usage !== null
              ? { ok: true, masked: maskValue(key), ...usage }
              : { ok: false, masked: maskValue(key), error: 'usage unavailable' })
          } catch (error) {
            perKey.push({ ok: false, masked: maskValue(key), error: String(error && error.message ? error.message : error) })
          }
          if (controller.signal.aborted) break
        }
        const okRows = perKey.filter((row) => row.ok)
        const plan = okRows.find((row) => typeof row.currentPlan === 'string' && row.currentPlan.length > 0)
        const sumBreakdown = {}
        for (const name of ['search', 'extract', 'crawl', 'map', 'research', 'paygo']) {
          const values = okRows
            .map((row) => (row.breakdown !== undefined && row.breakdown !== null ? row.breakdown[name] : null))
            .filter((value) => typeof value === 'number')
          sumBreakdown[name] = values.length > 0 ? values.reduce((sum, value) => sum + value, 0) : null
        }
        return send(res, 200, {
          ok: true,
          enabled: runtime.enabled,
          perKey,
          totals: {
            keys: keys.length,
            okKeys: okRows.length,
            usage: okRows.reduce((sum, row) => sum + (row.usage || 0), 0),
            planUsage: okRows.reduce((sum, row) => sum + (row.planUsage || 0), 0),
            planLimit: okRows.every((row) => row.planLimit !== null) ? okRows.reduce((sum, row) => sum + row.planLimit, 0) : null,
            currentPlan: plan !== undefined ? plan.currentPlan : null,
            breakdown: sumBreakdown,
          },
        })
      } catch (error) {
        // A dropped client is expected (hover ended); there is nobody to answer.
        if (!controller.signal.aborted) {
          send(res, 500, { ok: false, error: String(error && error.message ? error.message : error) })
        }
      } finally {
        if (typeof res.off === 'function') res.off('close', onClose)
        else if (typeof res.removeListener === 'function') res.removeListener('close', onClose)
      }
    },
  }), 'dsh-tavily-switch: route /api/tavily-usage')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/tavily-manager',
    handler: async (req, res) => {
      if (credentials === undefined) return send(res, 500, { ok: false, error: 'credentials service unavailable' })
      try {
        const url = new URL(req.url || '/', 'http://x')
        if (req.method === 'GET') {
          const reveal = url.searchParams.get('reveal')
          const { values: keys, source } = await collectStoredKeys(credentials, runtime)
          if (reveal !== null) {
            const match = keys.find((key) => maskValue(key) === reveal)
            if (match === undefined) return send(res, 404, { ok: false, error: 'key not found' })
            return send(res, 200, { ok: true, value: match })
          }
          return send(res, 200, { ok: true, ...(await buildManagerPayload(credentials, runtime, keys, source)) })
        }
        if (req.method === 'POST') {
          const body = await readBody(req)
          if (typeof body.enabled === 'boolean') runtime.enabled = body.enabled
          const strategy = isValidStrategy(body.strategy) ? body.strategy : runtime.strategy
          const addValues = Array.isArray(body.add)
            ? body.add.map((item) => typeof item === 'string' ? item.trim() : '').filter((value) => value.length > 0)
            : []
          const removeMasked = Array.isArray(body.remove)
            ? body.remove.filter((item) => typeof item === 'string' && item.length > 0)
            : []

          let { values: stored, source } = await collectStoredKeys(credentials, runtime)
          if (removeMasked.length > 0) {
            stored = stored.filter((key) => !removeMasked.includes(maskValue(key)))
          }
          let values = [...stored]
          for (const value of addValues) {
            if (!values.includes(value)) values.push(value)
          }

          const keyChanges = addValues.length > 0 || removeMasked.length > 0
          const canWriteList = await refWritable(credentials, TAVILY_KEYS_REF)
          const canWritePrimary = await refWritable(credentials, TAVILY_PRIMARY_REF)
          const READONLY_LIST = 'TAVILY_API_KEYS is supplied read-only by the launching environment, so the key list cannot be changed here. Unset it in the shell you start dsh from, or manage keys in ~/.dsh/.credentials.yaml.'
          const READONLY_PRIMARY = 'That key comes from TAVILY_API_KEY, which the launching environment supplies read-only. Unset it in the shell you start dsh from.'

          if (keyChanges) {
            if (!canWriteList && (addValues.length > 0 || removeMasked.length > 0)) {
              return send(res, 409, { ok: false, error: READONLY_LIST })
            }
            if (!canWritePrimary && source === 'primary' && removeMasked.length > 0) {
              return send(res, 409, { ok: false, error: READONLY_PRIMARY })
            }
            if (values.length === 0 && !canWritePrimary) {
              const inherited = parseKeyList(await resolveRef(credentials, TAVILY_PRIMARY_REF) ?? '')
              if (inherited.length > 0) return send(res, 409, { ok: false, error: READONLY_PRIMARY })
            }

            if (values.length === 0) {
              await credentials.unset(TAVILY_KEYS_REF)
              await syncPrimary(credentials, null)
            } else {
              if (strategy !== 'rotate') {
                const usageRows = await Promise.all(values.map(async (value) => ({ value, usage: await fetchUsageFor(runtime, value) })))
                const usageOf = (value) => {
                  const row = usageRows.find((r) => r.value === value)
                  return row !== undefined && row.usage !== null ? row.usage : null
                }
                values = orderKeys(values, strategy, usageOf)
              }
              await credentials.set(TAVILY_KEYS_REF, values.join(','))
              await syncPrimary(credentials, values[0])
            }
            source = 'list'
          }

          runtime.keys = values
          runtime.strategy = strategy
          runtime.keySavedAt = stampSavedAt(runtime.keySavedAt, values)
          persistRuntime(runtime)

          return send(res, 200, { ok: true, ...(await buildManagerPayload(credentials, runtime, values, source)) })
        }
        return send(res, 405, { ok: false, error: 'method not allowed' })
      } catch (error) {
        send(res, 500, { ok: false, error: String(error && error.message ? error.message : error) })
      }
    },
  }), 'dsh-tavily-switch: route /api/tavily-manager')
}
