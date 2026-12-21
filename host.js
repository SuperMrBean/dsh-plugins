/**
 * Host half of dsh-files-content-search.
 *
 * Registers one authenticated exact HTTP route for a Session-scoped content
 * search. The search uses the same packaged ripgrep as DSH's own
 * workspace-file search, so the workspace's `.gitignore`, hidden-entry and
 * exclusion-rule preferences behave the same way. Results are grouped by file
 * and include line numbers plus the matched line text for the sidebar UI.
 */
import { spawnRipgrep, readRipgrepLines } from '@deepseek-ai/dsh-util-ripgrep'

export const name = 'dsh-files-content-search'

export const inject = ['webServer', 'fs', 'sandboxPolicy', 'sessions']

const ROUTE = '/dsh-files-content-search/search'
const REQUEST_LIMIT_BYTES = 64 * 1024
const VCS_NAMES = ['.git', '.svn', '.hg', '.bzr', '.jj', '.sl']

const DEFAULTS = {
  maxFiles: 200,
  maxMatches: 500,
  maxPerFile: 50,
  maxLineLength: 400,
  maxFileBytes: 1024 * 1024,
  graceMs: 3000,
  timeoutMs: 30000,
  stderrMaxBytes: 65536,
}

function positiveInt(value, fallback) {
  return Number.isSafeInteger(value) && value > 0 ? value : fallback
}

function ok(value) {
  return { ok: true, value }
}

function failure(code, message) {
  return { ok: false, error: { code, message, details: {} } }
}

function sendJson(res, status, body) {
  if (res.writableEnded) return
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

async function readJson(req, limit) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.length
    if (size > limit) throw new Error(`request body exceeds ${limit} bytes`)
    chunks.push(bytes)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

/** Quote a path as a literal ripgrep glob component. */
function exclusion(path) {
  const literal = path.replace(/[\\*?[\]{}!]/g, '\\$&')
  return `--glob=!${path.includes('/') ? '/' : ''}${literal}`
}

function normalizePath(path) {
  let normalized = path.replace(/\\/g, '/')
  while (normalized.startsWith('./')) normalized = normalized.slice(2)
  return normalized
}

function basename(path) {
  return path.slice(path.lastIndexOf('/') + 1)
}

/** The line as the UI draws it, without its line terminator. */
function lineText(raw) {
  return raw.replace(/\r?\n$/, '')
}

/**
 * Keep a very long line readable around the first match. The ellipses are
 * part of the returned text so the UI's highlight offsets still line up.
 */
function clipLine(text, query, maxLength) {
  if (text.length <= maxLength) return text
  const index = text.toLowerCase().indexOf(query.toLowerCase())
  const start = index > maxLength / 2 ? Math.max(0, index - Math.floor(maxLength / 4)) : 0
  const end = Math.min(text.length, start + maxLength)
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}

function resolveLimits(config) {
  const source = config !== null && typeof config === 'object' ? config : {}
  return {
    maxFiles: positiveInt(source.maxFiles, DEFAULTS.maxFiles),
    maxMatches: positiveInt(source.maxMatches, DEFAULTS.maxMatches),
    maxPerFile: positiveInt(source.maxPerFile, DEFAULTS.maxPerFile),
    maxLineLength: positiveInt(source.maxLineLength, DEFAULTS.maxLineLength),
    maxFileBytes: positiveInt(source.maxFileBytes, DEFAULTS.maxFileBytes),
    graceMs: positiveInt(source.graceMs, DEFAULTS.graceMs),
    timeoutMs: positiveInt(source.timeoutMs, DEFAULTS.timeoutMs),
    stderrMaxBytes: positiveInt(source.stderrMaxBytes, DEFAULTS.stderrMaxBytes),
  }
}

async function resolveWorkspaceRoot(ctx, sessionId, signal) {
  const live = ctx.sessions.get(sessionId)?.header
  const stored = live === undefined ? await ctx.get('sessionPersistence')?.stat(sessionId) : undefined
  const header = live ?? stored?.header
  if (header === undefined) return undefined
  const workspaceRoot = header.cwd ?? ctx.sandboxPolicy.workspaceRoot
  const root = await ctx.fs.resolve(workspaceRoot, { signal })
  const info = await ctx.fs.stat(root, signal)
  if (info === undefined) {
    return { error: failure('workspace-file/not-found', `no entry at "${workspaceRoot}"`) }
  }
  if (info.type !== 'directory') {
    return { error: failure('workspace-file/not-directory', `"${workspaceRoot}" is a ${info.type}`) }
  }
  return { cwd: ctx.fs.processPath(root) }
}

async function contentSearch(ctx, payload, signal, limits) {
  if (payload === null || typeof payload !== 'object') {
    return failure('gateway/bad-request', 'search payload must be an object')
  }
  const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId : ''
  if (sessionId.length === 0) return failure('gateway/bad-request', 'sessionId is required')
  const query = typeof payload.query === 'string' ? payload.query.trim() : ''
  if (query.length === 0) return failure('gateway/bad-request', 'query must not be blank')
  const excludedPaths = Array.isArray(payload.excludedPaths)
    ? payload.excludedPaths.filter(path => typeof path === 'string')
    : []
  const includeHidden = payload.includeHidden === true
  const respectGitignore = payload.respectGitignore !== false

  signal.throwIfAborted()
  const workspace = await resolveWorkspaceRoot(ctx, sessionId, signal)
  if (workspace === undefined) return failure('workspace-file/unknown-workspace', 'no workspace is known for this session')
  if (workspace.error !== undefined) return workspace.error

  const subprocess = ctx.get('subprocess')
  if (subprocess === undefined) {
    return failure('files-content-search/failed', 'Workspace content search requires a subprocess provider')
  }

  const timeout = new AbortController()
  const timer = setTimeout(() => {
    timeout.abort(new Error('Workspace content search timed out; narrow the workspace or increase the timeout'))
  }, limits.timeoutMs)
  const combined = AbortSignal.any([signal, timeout.signal])

  try {
    const handle = await spawnRipgrep(subprocess, {
      argv: [
        '--json',
        '--sort=path',
        '--path-separator=/',
        '--fixed-strings',
        '--ignore-case',
        '--max-filesize',
        String(limits.maxFileBytes),
        '--max-count',
        String(limits.maxPerFile),
        ...(includeHidden ? ['--hidden'] : []),
        ...(respectGitignore ? [] : ['--no-ignore']),
        ...[...VCS_NAMES, ...excludedPaths].map(exclusion),
        '--',
        query,
      ],
      cwd: workspace.cwd,
      stdio: { stdin: 'ignore', stdout: 'pipe', stderr: { maxBytes: limits.stderrMaxBytes } },
      graceMs: limits.graceMs,
      signal: combined,
    })

    const files = new Map()
    let matchCount = 0
    let cut = false
    const run = await readRipgrepLines(handle, '\n', (line) => {
      if (line.length === 0) return true
      let event
      try {
        event = JSON.parse(line)
      } catch {
        return true
      }
      if (event.type !== 'match') return true
      const data = event.data
      if (data === null || typeof data !== 'object') return true
      const rawPath = data.path?.text
      const lineNumber = data.line_number
      const rawLine = data.lines?.text
      if (typeof rawPath !== 'string' || typeof lineNumber !== 'number' || typeof rawLine !== 'string') return true
      const path = normalizePath(rawPath)
      let file = files.get(path)
      if (file === undefined) {
        if (files.size >= limits.maxFiles) {
          cut = true
          return false
        }
        file = { path, name: basename(path), matches: [] }
        files.set(path, file)
      }
      file.matches.push({
        line: lineNumber,
        text: clipLine(lineText(rawLine), query, limits.maxLineLength),
      })
      matchCount += 1
      if (matchCount >= limits.maxMatches) {
        cut = true
        return false
      }
      return true
    })

    const outcome = run.outcome
    const stopped = run.stopped
    combined.throwIfAborted()
    if (!stopped && outcome.signal === null && outcome.exitCode !== 0 && outcome.exitCode !== 1 && outcome.exitCode !== 2) {
      const stderr = handle.collected.stderr?.readFrom(0).text.trim() ?? ''
      return failure(
        'files-content-search/failed',
        `Workspace content search exited with code ${outcome.exitCode}; check the subprocess provider${stderr.length > 0 ? `: ${stderr}` : ''}`,
      )
    }
    const sorted = [...files.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
    return ok({
      files: sorted,
      matchCount,
      truncated: cut,
      incomplete: outcome.exitCode === 2,
    })
  } catch (error) {
    if (signal.aborted) throw error
    return failure('files-content-search/failed', error instanceof Error ? error.message : String(error))
  } finally {
    clearTimeout(timer)
  }
}

export function apply(ctx, config) {
  const limits = resolveLimits(config)
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    handler: async (req, res) => {
      const connection = ctx.get('connection')
      if (connection === undefined || typeof connection.requestRejection !== 'function') {
        sendJson(res, 503, failure('files-content-search/unavailable', 'Connection authorization is unavailable'))
        return
      }
      let rejection
      try {
        rejection = connection.requestRejection(req)
      } catch {
        rejection = 403
      }
      if (rejection !== undefined) {
        sendJson(res, rejection, failure('files-content-search/forbidden', 'Request is not authorized'))
        return
      }
      if (req.method !== 'POST') {
        sendJson(res, 405, failure('gateway/bad-request', 'Only POST is accepted'))
        return
      }
      const controller = new AbortController()
      if (typeof res.on === 'function') {
        res.on('close', () => { if (!res.writableEnded) controller.abort() })
      }
      let payload
      try {
        payload = await readJson(req, REQUEST_LIMIT_BYTES)
      } catch (error) {
        if (!controller.signal.aborted) {
          sendJson(res, 400, failure('gateway/bad-request', error instanceof Error ? error.message : String(error)))
        }
        return
      }
      try {
        const result = await contentSearch(ctx, payload, controller.signal, limits)
        if (!controller.signal.aborted) sendJson(res, 200, result)
      } catch (error) {
        if (!controller.signal.aborted) {
          sendJson(res, 500, failure('files-content-search/failed', error instanceof Error ? error.message : String(error)))
        }
      }
    },
  }), 'dsh-files-content-search: content-search route')
}
