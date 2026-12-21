/**
 * The Host-backed content search used by the files sidebar.
 *
 * The Host runs packaged ripgrep and returns per-file line matches. The
 * client keeps the native filename/path search too, then merges both answers
 * into one file-grouped result the navigator draws.
 */
import type { SessionId } from '@deepseek-ai/dsh-session/types'

/** One matched line, as the sidebar draws it. */
export interface ContentSearchMatch {
  /** 1-based line number. */
  readonly line: number
  /** The matched line's text, possibly clipped around the first match. */
  readonly text: string
}

/** One file group in a content search. */
export interface ContentSearchFile {
  /** `/`-separated path relative to the workspace root. */
  readonly path: string
  /** The file's basename. */
  readonly name: string
  /** Content hits in line order; empty for a file-name-only match. */
  readonly matches: readonly ContentSearchMatch[]
  /** Whether the file name or relative path matched the query. */
  nameMatch: boolean
}

/** What one content search answers. */
export interface ContentSearchAnswer {
  /** Files with at least one content hit. */
  readonly files: readonly ContentSearchFile[]
  /** Number of content hits returned. */
  readonly matchCount: number
  /** More content matches existed than the Host returned. */
  readonly truncated: boolean
  /** Part of the workspace could not be searched. */
  readonly incomplete: boolean
}

/** The request both the Host content search and the native name search receive. */
export interface ContentSearchRequest {
  /** The query without surrounding whitespace; never empty. */
  readonly query: string
  /** Enabled workspace exclusion rules, in list order. */
  readonly excludedPaths: readonly string[]
  /** Whether hidden entries and files may participate. */
  readonly includeHidden: boolean
  /** Whether `.gitignore` and other ignore files apply. */
  readonly respectGitignore: boolean
}

/** One client-side content search. */
export type SearchContentWorkspace = (
  sessionId: SessionId,
  request: ContentSearchRequest,
  signal: AbortSignal,
) => Promise<{ readonly ok: true; readonly value: ContentSearchAnswer } | { readonly ok: false; readonly error: { readonly code: string; readonly message: string; readonly details: object } }>

function failed(code: string, message: string): { readonly ok: false; readonly error: { readonly code: string; readonly message: string; readonly details: object } } {
  return { ok: false, error: { code, message, details: {} } }
}

/**
 * Bind the content search to this plugin's authenticated Host route.
 * @returns the search the files face performs.
 */
export function createContentSearch(): SearchContentWorkspace {
  return async (sessionId, request, signal) => {
    let response
    try {
      response = await fetch('/dsh-files-content-search/search', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ sessionId, ...request }),
        signal,
      })
    } catch (error) {
      if (signal.aborted) throw error
      return failed('files-content-search/failed', error instanceof Error ? error.message : String(error))
    }
    const payload = await response.json().catch(() => undefined)
    if (payload !== null && typeof payload === 'object' && 'ok' in payload) {
      if (payload.ok === true) return payload
      const error = payload.error
      if (error !== null && typeof error === 'object') {
        return failed(
          typeof error.code === 'string' ? error.code : 'files-content-search/failed',
          typeof error.message === 'string' ? error.message : `HTTP ${response.status}`,
        )
      }
    }
    return failed('files-content-search/failed', `HTTP ${response.status}`)
  }
}
