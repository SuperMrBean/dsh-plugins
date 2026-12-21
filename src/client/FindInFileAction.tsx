/** Find-in-file action for the document preview header. */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { IconSearchOutlineRegular, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/client'
import { FindController, type FindResult } from './find-in-file.ts'
import type {} from './locales.ts'
import css from './FindInFile.module.css'

let instanceCounter = 0

const EMPTY: FindResult = { count: 0, current: -1, unsupported: false, highlighted: false }

/** Props of the document-header find action. */
export type FindInFileActionProps =
  PropsRuntime<'sidebar.right.tab.document.actions'>
  & PropsLocale<'sidebarFiles'>

/**
 * A magnifier in the preview header that opens an inline find bar over the
 * file content. Matches are highlighted with the CSS Custom Highlight API and
 * scrolled into view without rewriting the renderer's DOM.
 */
export function FindInFileAction({ absolutePath, t }: FindInFileActionProps): ReactNode {
  const anchorRef = useRef<HTMLSpanElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [finder] = useState(() => new FindController(++instanceCounter))
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [result, setResult] = useState<FindResult>(EMPTY)
  const queryRef = useRef(query)
  const caseSensitiveRef = useRef(caseSensitive)

  const previewRoot = (): HTMLElement | null => {
    const anchor = anchorRef.current
    if (anchor === null) return null
    const root = anchor.closest('[data-textpreview-state]')
    return root instanceof HTMLElement ? root : null
  }

  const closeFind = (): void => {
    setOpen(false)
    finder.clear()
    setResult(EMPTY)
  }

  useEffect(() => {
    queryRef.current = query
  }, [query])

  useEffect(() => {
    caseSensitiveRef.current = caseSensitive
  }, [caseSensitive])

  // A new file owns a new preview body; old queries and highlights do not cross it.
  useEffect(() => {
    setOpen(false)
    setQuery('')
    setResult(EMPTY)
    finder.clear()
  }, [absolutePath, finder])

  useEffect(() => () => { finder.clear() }, [finder])

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
    return () => { cancelAnimationFrame(frame) }
  }, [open])

  useEffect(() => {
    if (!open) return
    const root = previewRoot()
    finder.setPreviewRoot(root)
    if (query.length === 0) {
      finder.search('', caseSensitive)
      setResult(EMPTY)
      return
    }
    setResult(finder.search(query, caseSensitive, { preserve: false, scroll: true }))
  }, [open, query, caseSensitive, finder])

  // Loading more pages, reloading, or switching renderers replaces the content DOM.
  useEffect(() => {
    if (!open) return
    const body = previewRoot()?.querySelector<HTMLElement>('[data-textpreview-body]')
    if (body === null || body === undefined) return
    let frame = 0
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const nextQuery = queryRef.current
        if (nextQuery.length === 0) return
        finder.setPreviewRoot(previewRoot())
        setResult(finder.search(nextQuery, caseSensitiveRef.current, { preserve: true, scroll: false }))
      })
    })
    observer.observe(body, { childList: true, subtree: true, characterData: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [open, finder])

  const status = query.length === 0
    ? ''
    : result.unsupported
      ? t('find.unsupported')
      : result.count === 0
        ? t('find.noResults')
        : `${result.current + 1}/${result.count}`

  const move = (step: 1 | -1): void => {
    if (query.length === 0) return
    setResult(finder.move(step))
  }

  return (
    <span ref={anchorRef} className={css.anchor}>
      <Tooltip label={t('find.open')} side="bottom" delayMs={500}>
        <button
          type="button"
          className={css.tool}
          aria-label={t('find.open')}
          aria-pressed={open}
          data-document-find-toggle
          onClick={() => {
            if (open) closeFind()
            else setOpen(true)
          }}
        >
          <IconSearchOutlineRegular />
        </button>
      </Tooltip>
      {open && (
        <div className={css.findBar} role="search" data-document-find-bar>
          <input
            ref={inputRef}
            className={css.input}
            type="text"
            value={query}
            placeholder={t('find.placeholder')}
            aria-label={t('find.placeholder')}
            spellCheck={false}
            autoComplete="off"
            data-document-find-input
            onChange={(event) => { setQuery(event.target.value) }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'Enter') {
                event.preventDefault()
                event.stopPropagation()
                move(event.shiftKey ? -1 : 1)
              } else if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                closeFind()
              }
            }}
          />
          <span className={css.count} aria-live="polite" data-document-find-count>{status}</span>
          <button
            type="button"
            className={css.option}
            aria-label={t('find.caseSensitive')}
            aria-pressed={caseSensitive}
            title={t('find.caseSensitive')}
            data-document-find-case
            onClick={() => { setCaseSensitive(value => !value) }}
          >
            Aa
          </button>
          <button
            type="button"
            className={css.iconButton}
            aria-label={t('find.previous')}
            title={t('find.previous')}
            disabled={result.count === 0}
            data-document-find-prev
            onClick={() => { move(-1) }}
          >
            ↑
          </button>
          <button
            type="button"
            className={css.iconButton}
            aria-label={t('find.next')}
            title={t('find.next')}
            disabled={result.count === 0}
            data-document-find-next
            onClick={() => { move(1) }}
          >
            ↓
          </button>
          <button
            type="button"
            className={css.iconButton}
            aria-label={t('find.close')}
            title={t('find.close')}
            data-document-find-close
            onClick={closeFind}
          >
            ×
          </button>
          <style>{`::highlight(${finder.allName}) { background-color: rgba(255, 208, 0, 0.38); } ::highlight(${finder.currentName}) { background-color: rgba(255, 140, 0, 0.75); }`}</style>
        </div>
      )}
    </span>
  )
}
