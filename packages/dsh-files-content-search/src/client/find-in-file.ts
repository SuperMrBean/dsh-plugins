/**
 * DOM-backed in-file find for the document preview.
 *
 * The preview's renderer owns its DOM, so this module never wraps or rewrites
 * text nodes. It builds a logical text stream from the rendered content,
 * finds literal occurrences, registers them with the CSS Custom Highlight API,
 * and scrolls the nearest preview scroller to the current match.
 */
export interface FindResult {
  /** Number of matches in the current file content. */
  readonly count: number
  /** Zero-based current match index, or -1 when there is no match. */
  readonly current: number
  /** The preview does not expose searchable text. */
  readonly unsupported: boolean
  /** The browser accepted the highlight ranges. */
  readonly highlighted: boolean
}

const EMPTY: FindResult = { count: 0, current: -1, unsupported: false, highlighted: false }

interface TextSegment {
  readonly node: Text
  readonly start: number
  readonly end: number
}

interface FoundMatch {
  readonly ranges: readonly Range[]
}

const BLOCK_TAGS = new Set([
  'P', 'DIV', 'LI', 'PRE', 'TR', 'TD', 'TH', 'BLOCKQUOTE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'FIGCAPTION', 'DT', 'DD', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'UL', 'OL',
])

const EXCLUDED_SELECTOR = [
  'button', 'input', 'textarea', 'select', '[role="button"]', '[contenteditable="true"]',
  '[aria-hidden="true"]', '[data-code-block-banner]', '[data-text-interaction-exclude]', 'script', 'style', 'svg',
].join(',')

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** The rendered file-content subtree for the preview, or undefined for a non-text preview. */
export function findSearchRoot(previewRoot: HTMLElement): HTMLElement | undefined {
  const body = previewRoot.querySelector<HTMLElement>('[data-textpreview-body]')
  if (body === null) return undefined
  const code = body.querySelector<HTMLElement>('[data-code-preview] [data-code-block-content] pre')
    ?? body.querySelector<HTMLElement>('[data-code-preview] pre')
  if (code !== null) return code
  const plain = body.querySelector<HTMLElement>('[data-textpreview-plain]')
  if (plain !== null) return plain
  const markdown = body.querySelector<HTMLElement>('[data-document-markdown]')
  if (markdown !== null) return markdown
  return undefined
}

function nearestBlock(element: Element, root: HTMLElement): Element {
  let current: Element | null = element
  while (current !== null && current !== root.parentElement) {
    if (BLOCK_TAGS.has(current.tagName)) return current
    current = current.parentElement
  }
  return root
}

function collectText(root: HTMLElement): { text: string; segments: readonly TextSegment[] } {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const segments: TextSegment[] = []
  let text = ''
  let lastBlock: Element | null = null
  let node = walker.nextNode()
  while (node !== null) {
    const textNode = node as Text
    const parent = textNode.parentElement
    if (parent !== null && parent.closest(EXCLUDED_SELECTOR) === null) {
      const data = textNode.data
      if (data.length > 0) {
        const block = nearestBlock(parent, root)
        if (segments.length > 0 && block !== lastBlock) text += '\n'
        const start = text.length
        text += data
        segments.push({ node: textNode, start, end: text.length })
        lastBlock = block
      }
    }
    node = walker.nextNode()
  }
  return { text, segments }
}

function occurrences(text: string, query: string, caseSensitive: boolean): readonly (readonly [number, number])[] {
  if (query.length === 0) return []
  let pattern: RegExp
  try {
    pattern = new RegExp(escapeRegExp(query), caseSensitive ? 'gu' : 'giu')
  } catch {
    return []
  }
  return [...text.matchAll(pattern)].map(match => [match.index, match.index + match[0].length] as const)
}

function rangesFor(segments: readonly TextSegment[], [start, end]: readonly [number, number]): readonly Range[] {
  const ranges: Range[] = []
  for (const segment of segments) {
    if (segment.end <= start) continue
    if (segment.start >= end) break
    const from = Math.max(start, segment.start) - segment.start
    const to = Math.min(end, segment.end) - segment.start
    if (to <= from) continue
    const range = document.createRange()
    try {
      range.setStart(segment.node, from)
      range.setEnd(segment.node, to)
      ranges.push(range)
    } catch {
      // A text node can disappear during a partial re-render; skip that part.
    }
  }
  return ranges
}

function highlightSupport(): { registry: { set(name: string, highlight: unknown): void; delete(name: string): void }; constructor: new (...ranges: readonly Range[]) => unknown } | undefined {
  const global = globalThis as {
    CSS?: { highlights?: { set(name: string, highlight: unknown): void; delete(name: string): void } }
    Highlight?: new (...ranges: readonly Range[]) => unknown
  }
  const registry = global.CSS?.highlights
  const constructor = global.Highlight
  return registry !== undefined && typeof constructor === 'function' ? { registry, constructor } : undefined
}

function scrollableAncestor(node: Node, previewRoot: HTMLElement): HTMLElement | undefined {
  let element: Element | null = node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement
  while (element !== null) {
    if (element instanceof HTMLElement) {
      const style = getComputedStyle(element)
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll' || style.overflowY === 'overlay')
        && element.scrollHeight > element.clientHeight + 1) return element
    }
    if (element === previewRoot) break
    element = element.parentElement
  }
  return undefined
}

function scrollIntoView(range: Range, previewRoot: HTMLElement): void {
  const rect = range.getClientRects()[0] ?? range.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return
  const scroller = scrollableAncestor(range.startContainer, previewRoot)
  if (scroller === undefined) return
  const bounds = scroller.getBoundingClientRect()
  const target = scroller.scrollTop + rect.top - bounds.top - (scroller.clientHeight - rect.height) / 2
  scroller.scrollTo({ top: Math.max(0, target), behavior: 'auto' })
}

/** One preview's find state; unique highlight names keep panes independent. */
export class FindController {
  readonly allName: string
  readonly currentName: string
  private previewRoot: HTMLElement | null = null
  private matches: readonly FoundMatch[] = []
  private current = -1

  constructor(instance: number) {
    this.allName = `dsh-file-find-all-${instance}`
    this.currentName = `dsh-file-find-current-${instance}`
  }

  setPreviewRoot(root: HTMLElement | null): void {
    this.previewRoot = root
  }

  /**
   * Search the rendered file content.
   * @param query - literal text to find.
   * @param caseSensitive - whether case must match.
   * @param options - keep the current index and optionally skip scrolling for a DOM refresh.
   */
  search(
    query: string,
    caseSensitive: boolean,
    options: { readonly preserve?: boolean; readonly scroll?: boolean } = {},
  ): FindResult {
    const root = this.previewRoot === null ? undefined : findSearchRoot(this.previewRoot)
    this.unregister()
    if (query.length === 0 || root === undefined) {
      this.matches = []
      this.current = -1
      return root === undefined && query.length > 0 ? { ...EMPTY, unsupported: true } : EMPTY
    }
    const { text, segments } = collectText(root)
    const found = occurrences(text, query, caseSensitive).map(span => ({ ranges: rangesFor(segments, span) }))
      .filter(match => match.ranges.length > 0)
    this.matches = found
    const previous = this.current
    this.current = found.length === 0 ? -1
      : options.preserve === true && previous >= 0 && previous < found.length ? previous : 0
    const highlighted = this.register()
    if (options.scroll !== false) this.scrollToCurrent()
    return { count: found.length, current: this.current, unsupported: false, highlighted }
  }

  /** Move to the next (step 1) or previous (-1) match, wrapping around. */
  move(step: 1 | -1): FindResult {
    if (this.matches.length === 0) return this.result()
    this.current = (this.current + step + this.matches.length) % this.matches.length
    const highlighted = this.register()
    this.scrollToCurrent()
    return { count: this.matches.length, current: this.current, unsupported: false, highlighted }
  }

  private result(): FindResult {
    return {
      count: this.matches.length,
      current: this.current,
      unsupported: false,
      highlighted: highlightSupport() !== undefined,
    }
  }

  private scrollToCurrent(): void {
    const match = this.matches[this.current]
    if (match === undefined || this.previewRoot === null) return
    const range = match.ranges[0]
    if (range !== undefined) scrollIntoView(range, this.previewRoot)
  }

  private register(): boolean {
    const support = highlightSupport()
    if (support === undefined) return false
    const current = this.matches[this.current]
    support.registry.set(this.allName, new support.constructor(...this.matches.flatMap(match => [...match.ranges])))
    if (current === undefined) support.registry.delete(this.currentName)
    else support.registry.set(this.currentName, new support.constructor(...current.ranges))
    return true
  }

  private unregister(): void {
    const registry = (globalThis as { CSS?: { highlights?: { delete(name: string): void } } }).CSS?.highlights
    registry?.delete(this.allName)
    registry?.delete(this.currentName)
  }

  /** Remove all highlight ranges; call when the find bar closes or the component unmounts. */
  clear(): void {
    this.unregister()
    this.matches = []
    this.current = -1
  }
}
