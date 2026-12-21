/**
 * The workspace search, bound to both the Host's native `workspaceFiles.search`
 * (names/paths) and this plugin's `/files-content-search` RPC (file contents).
 *
 * The two Host calls run in parallel. Content hits carry line numbers and line
 * text for the navigator to draw; name/path hits are merged in as file rows
 * without content lines, so the native filename search keeps working. Matched
 * directories from the native search are retained so the result tree keeps the
 * original directory nodes.
 */
import type { ClientRemote, RemoteResult } from '@deepseek-ai/dsh-api-remotes/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { ContentSearchAnswer, ContentSearchFile, ContentSearchRequest, SearchContentWorkspace } from './content-search.ts'
import { createContentSearch } from './content-search.ts'

/** What one search asks the Host for. */
export interface WorkspaceSearchRequest extends ContentSearchRequest {}

/** One settled search's merged results. */
export interface WorkspaceSearchAnswer {
  /** File groups, sorted by relative path. */
  readonly files: readonly ContentSearchFile[]
  /** Directory matches returned by the native name/path search. */
  readonly directories: readonly string[]
  /** Number of content matches returned. */
  readonly matchCount: number
  /** Whether more matches existed than the Host returned. */
  readonly truncated: boolean
  /** Whether part of the workspace could not be searched. */
  readonly incomplete: boolean
}

/**
 * One workspace search. The session travels with the call because both Host
 * searches resolve the workspace root from it. A failure settles the result's
 * error branch; aborting `signal` lets the caller drop the answer.
 */
export type SearchWorkspace = (
  sessionId: SessionId,
  request: WorkspaceSearchRequest,
  signal: AbortSignal,
) => Promise<RemoteResult<WorkspaceSearchAnswer>>

/** The slice of the Client Remote face the name search calls. */
export type WorkspaceFilesSearchRemote = {
  readonly workspaceFiles: Pick<ClientRemote['workspaceFiles'], 'search'>
}

function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/**
 * Bind the workspace search to one Remote face and this plugin's content route.
 * @param remote - the Client Remote face carrying the `workspaceFiles` namespace.
 * @returns the search the tree's face performs.
 */
export function createSearch(remote: WorkspaceFilesSearchRemote): SearchWorkspace {
  const searchContent: SearchContentWorkspace = createContentSearch()
  return async (sessionId, request, signal) => {
    const [content, names] = await Promise.all([
      searchContent(sessionId, request, signal),
      remote.workspaceFiles.search(sessionId, request, signal),
    ])
    if (!content.ok) return content as RemoteResult<WorkspaceSearchAnswer>
    const answer: ContentSearchAnswer = content.value
    const byPath = new Map<string, ContentSearchFile>()
    const directories = new Set<string>()
    for (const file of answer.files) {
      byPath.set(file.path, { ...file, nameMatch: false })
    }
    let truncated = answer.truncated
    let incomplete = answer.incomplete
    if (names.ok) {
      for (const match of names.value.matches) {
        if (match.type === 'directory') {
          directories.add(match.path)
          continue
        }
        if (match.type !== 'file') continue
        const existing = byPath.get(match.path)
        if (existing !== undefined) existing.nameMatch = true
        else byPath.set(match.path, { path: match.path, name: basename(match.path), matches: [], nameMatch: true })
      }
      truncated ||= names.value.truncated
      incomplete ||= names.value.incomplete
    }
    const files = [...byPath.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
    return {
      ok: true,
      value: {
        files,
        directories: [...directories].sort(),
        matchCount: files.reduce((total, file) => total + file.matches.length, 0),
        truncated,
        incomplete,
      },
    }
  }
}
