/**
 * Persistent runtime state for dsh-tavily-switch.
 *
 * State lives in one JSON file under the harness home (`~/.dsh/` or
 * `$DSH_HOME`), keyed away from the credentials service so no secret is ever
 * written here. The file only records the switch position, the key strategy,
 * and per-key save dates (keyed by masked fingerprint).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'
import { maskValue, readJsonFile } from './lib.js'

export const STATE_FILE = 'tavily-switch.json'

export function statePath() {
  return join(resolveDshHome(), STATE_FILE)
}

function defaultState() {
  return { enabled: true, strategy: 'rotate', keySavedAt: {} }
}

/** Read the state file, falling back to defaults on missing/broken content. */
export function readState() {
  const raw = readJsonFile(statePath(), null)
  if (raw === null) return defaultState()
  const enabled = typeof raw.enabled === 'boolean' ? raw.enabled : true
  const strategy = typeof raw.strategy === 'string' && ['rotate', 'low-usage-first', 'high-usage-first'].includes(raw.strategy)
    ? raw.strategy
    : 'rotate'
  const keySavedAt = raw.keySavedAt !== undefined && typeof raw.keySavedAt === 'object' && raw.keySavedAt !== null && !Array.isArray(raw.keySavedAt)
    ? raw.keySavedAt
    : {}
  return { enabled, strategy, keySavedAt }
}

/** Persist the given state, creating the home directory if needed. */
export function writeState(state) {
  const path = statePath()
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 })
}

/** Record a save date for every key that lacks one; returns the merged map. */
export function stampSavedAt(keySavedAt, keys) {
  const next = { ...keySavedAt }
  const now = new Date().toISOString()
  for (const key of keys) {
    const masked = maskValue(key)
    if (next[masked] === undefined) next[masked] = now
  }
  return next
}

/**
 * The in-memory runtime shared by the provider and the backend routes. It
 * mirrors the persisted state plus the cached key list (the provider's sync
 * `available()` cannot resolve credentials, so the backend keeps this cache
 * warm on boot and after every write).
 */
export function createRuntime() {
  const persisted = readState()
  return {
    enabled: persisted.enabled,
    strategy: persisted.strategy,
    keySavedAt: persisted.keySavedAt,
    /** Cached key values (plain strings). */
    keys: [],
    /** usage cache: key → { at, details }. */
    usageCache: new Map(),
    /** Round-robin cursor for the search path. */
    rotation: 0,
    /**
     * Live search activity, so the UI can prove which backend actually served
     * each request. The Tavily usage endpoint is an account-level quota that
     * updates on Tavily's own schedule, so it can NOT be used to tell whether a
     * given search went to Tavily — this counter can.
     */
    activity: newActivity(),
  }
}

/** Fresh activity record: last backend used, when, and per-backend counts. */
export function newActivity() {
  return { lastBackend: null, lastAt: null, counts: { tavily: 0, official: 0 }, toolCalls: 0 }
}

/**
 * Record that `backend` (`tavily` | `official`) served one search. `kind`
 * distinguishes the built-in `web_search` provider path from a direct
 * `tavily_*` tool call.
 */
export function recordSearch(runtime, backend, kind = 'provider') {
  if (runtime.activity === undefined || runtime.activity === null) runtime.activity = newActivity()
  const activity = runtime.activity
  activity.lastBackend = backend
  activity.lastAt = Date.now()
  if (activity.counts[backend] === undefined) activity.counts[backend] = 0
  activity.counts[backend] += 1
  if (kind === 'tool') activity.toolCalls += 1
  return activity
}
