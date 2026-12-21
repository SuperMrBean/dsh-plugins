/** Shared highlight renderer for content search, file names, and match rows. */
import type { ReactNode } from 'react'
import { matchRanges } from './search-tree.ts'
import css from './FilesBody.module.css'

/**
 * Render one string with every case-insensitive occurrence of the query
 * wrapped in a highlight element.
 */
export function Highlight({ text, query }: { readonly text: string; readonly query: string }): ReactNode {
  const ranges = matchRanges(text, query)
  if (ranges.length === 0) return text
  const parts: ReactNode[] = []
  let last = 0
  for (const [from, to] of ranges) {
    if (from > last) parts.push(text.slice(last, from))
    parts.push(<mark key={from} className={css.searchHighlight}>{text.slice(from, to)}</mark>)
    last = to
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}
