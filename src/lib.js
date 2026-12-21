/**
 * Pure helpers for the Tavily switch plugin (exported for tests).
 */
import { readFileSync } from 'node:fs'

/** Stable id this plugin's search provider registers under. */
export const TAVILY_PROVIDER_ID = 'tavily'

/** Stable id of the built-in DeepSeek search provider (see dsh-base patch). */
export const OFFICIAL_PROVIDER_ID = 'deepseek-official'

/** Credential reference holding the comma-separated key list. */
export const TAVILY_KEYS_REF = 'TAVILY_API_KEYS'

/** Derived primary key reference (kept in sync with the first list entry). */
export const TAVILY_PRIMARY_REF = 'TAVILY_API_KEY'

/** Key usage strategies. */
export const STRATEGIES = ['rotate', 'low-usage-first', 'high-usage-first']

export function isValidStrategy(value) {
  return STRATEGIES.includes(value)
}

/**
 * Mask a key for display: `first12…last4`; comma-separated lists are masked
 * per part. Never reveals more than a fingerprint.
 */
export function maskValue(value) {
  if (typeof value !== 'string' || value.length === 0) return ''
  return value.split(',').map((part) => {
    const p = part.trim()
    if (p.length <= 12) return '••••'
    return p.slice(0, 12) + '…' + p.slice(-4)
  }).join(', ')
}

/** Split a comma-separated credential value into trimmed, deduped keys. */
export function parseKeyList(value) {
  if (typeof value !== 'string') return []
  const seen = new Set()
  const out = []
  for (const part of value.split(',')) {
    const key = part.trim()
    if (key.length > 0 && !seen.has(key)) {
      seen.add(key)
      out.push(key)
    }
  }
  return out
}

/**
 * Order keys according to a strategy. `usageOf(key)` returns a number or null
 * (unknown usage is treated as 0). `rotate` keeps the given order.
 */
export function orderKeys(values, strategy, usageOf) {
  if (strategy === 'rotate') return [...values]
  const usageOfKey = (value) => {
    const usage = usageOf(value)
    return usage !== null && typeof usage === 'number' ? usage : 0
  }
  const sorted = [...values]
  sorted.sort((a, b) => strategy === 'low-usage-first'
    ? usageOfKey(a) - usageOfKey(b)
    : usageOfKey(b) - usageOfKey(a))
  return sorted
}

/**
 * Resolve the effective key list from the credentials service, then cache it
 * on `runtime.keys`. `TAVILY_API_KEYS` (comma-separated) is authoritative;
 * `TAVILY_API_KEY` is a fallback for a deployment that only sets the classic
 * single-key variable. Returns the warm cache when both refs are empty.
 *
 * Shared by the search provider and the direct tools so their key resolution
 * can never drift — a primary-only deployment is available at boot, exactly
 * like the backend's `collectStoredKeys` already allowed.
 */
export async function resolveTavilyKeys(credentials, runtime, logger) {
  for (const ref of [TAVILY_KEYS_REF, TAVILY_PRIMARY_REF]) {
    try {
      const resolved = await credentials.resolve(ref)
      if (resolved !== undefined && resolved !== null && typeof resolved.value === 'string' && resolved.value.length > 0) {
        const list = parseKeyList(resolved.value)
        if (list.length > 0) {
          runtime.keys = list
          return list
        }
      }
    } catch (error) {
      logger?.warn?.('tavily: credential %s resolution failed: %s', ref, error instanceof Error ? error.message : String(error))
    }
  }
  return runtime.keys
}

/** Read a JSON object file; `fallback` on missing or unparsable content. */
export function readJsonFile(path, fallback) {
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

/** Clamp a number into [min, max]; `fallback` when not finite. */
export function clampInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}
