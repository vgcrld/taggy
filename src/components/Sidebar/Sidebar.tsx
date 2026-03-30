import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { InlineConfirmDelete } from '../InlineConfirmDelete'
import { applyPageFilters } from '../../utils/tagUtils'
import { useAppStore } from '../../store/useAppStore'

export function Sidebar() {
  const pages = useAppStore((s) => s.pages)
  const tagFilters = useAppStore((s) => s.tagFilters)
  const templateFilterNames = useAppStore((s) => s.templateFilterNames)
  const activePageId = useAppStore((s) => s.activePageId)
  const setActivePageId = useAppStore((s) => s.setActivePageId)
  const addPage = useAppStore((s) => s.addPage)
  const duplicatePage = useAppStore((s) => s.duplicatePage)
  const deletePages = useAppStore((s) => s.deletePages)

  const filteredPages = useMemo(
    () => applyPageFilters(pages, tagFilters, templateFilterNames),
    [pages, tagFilters, templateFilterNames],
  )

  const filtersExcludeEveryPage = useMemo(() => {
    return (
      pages.length > 0 &&
      filteredPages.length === 0 &&
      (Object.keys(tagFilters).some((k) => (tagFilters[k]?.length ?? 0) > 0) ||
        templateFilterNames.length > 0)
    )
  }, [pages.length, filteredPages.length, tagFilters, templateFilterNames])

  /**
   * Prefer filtered list; if filters match nothing, show all pages (otherwise the sidebar is empty and
   * new pages with no tags never appear). If the active page is missing from the filtered list, prepend it.
   */
  const displayPages = useMemo(() => {
    if (pages.length === 0) return []

    const f = filteredPages
    if (f.length === 0) {
      return pages
    }

    if (!activePageId) return f
    if (f.some((p) => p.id === activePageId)) return f
    const active = pages.find((p) => p.id === activePageId)
    if (!active) return f
    return [active, ...f]
  }, [pages, filteredPages, activePageId])

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const anchorIndexRef = useRef<number | null>(null)
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false)

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set())
    anchorIndexRef.current = null
    setBulkDeleteConfirmOpen(false)
  }, [setBulkDeleteConfirmOpen])

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      if (bulkDeleteConfirmOpen) {
        ev.preventDefault()
        setBulkDeleteConfirmOpen(false)
        return
      }
      if (selectedIds.size === 0) return
      const el = document.activeElement as HTMLElement | null
      const tag = el?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return
      ev.preventDefault()
      clearSelection()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [bulkDeleteConfirmOpen, selectedIds.size, clearSelection])

  function handleRowClick(ev: React.MouseEvent, pageId: string, index: number) {
    if (ev.shiftKey) {
      const anchor = anchorIndexRef.current ?? index
      const from = Math.min(anchor, index)
      const to = Math.max(anchor, index)
      const next = new Set<string>()
      for (let i = from; i <= to; i++) {
        const id = displayPages[i]?.id
        if (id) next.add(id)
      }
      setSelectedIds(next)
      setActivePageId(pageId)
      return
    }
    if (ev.metaKey || ev.ctrlKey) {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        if (next.has(pageId)) next.delete(pageId)
        else next.add(pageId)
        if (next.size === 0) {
          queueMicrotask(() => setBulkDeleteConfirmOpen(false))
        }
        return next
      })
      setActivePageId(pageId)
      anchorIndexRef.current = index
      return
    }
    setSelectedIds(new Set([pageId]))
    setActivePageId(pageId)
    anchorIndexRef.current = index
  }

  function handleNewPage() {
    clearSelection()
    addPage()
  }

  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-r border-[var(--border)] bg-[var(--panel)]">
      <div className="border-b border-[var(--border)] p-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Pages</h2>
        <p className="mt-1 text-[10px] leading-snug text-[var(--text-muted)]">
          Click · ⌘/Ctrl+click toggle · Shift+click range
        </p>
        <button
          type="button"
          className="mt-2 w-full rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white shadow hover:opacity-95"
          onClick={handleNewPage}
        >
          + New page
        </button>
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto p-2" aria-label="Pages">
        {pages.length === 0 ? (
          <p className="px-2 py-4 text-center text-sm text-[var(--text-muted)]">No pages yet.</p>
        ) : (
          <>
            {filtersExcludeEveryPage && (
              <p className="mb-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[10px] leading-snug text-[var(--text-h)]">
                Filters exclude every page — showing all pages. Clear filters on the right to narrow the list.
              </p>
            )}
            <ul className="space-y-1">
            {displayPages.map((p, index) => {
              const isSelected = selectedIds.has(p.id)
              const isActive = activePageId === p.id
              const hiddenByFilter =
                filteredPages.length > 0 && !filteredPages.some((x) => x.id === p.id)
              return (
                <li key={p.id} className="flex gap-1">
                  <button
                    type="button"
                    onClick={(e) => handleRowClick(e, p.id, index)}
                    className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left text-sm transition ${
                      isSelected
                        ? 'bg-[var(--accent)]/25 ring-2 ring-[var(--accent)]/50'
                        : isActive
                          ? 'bg-[var(--accent)]/12 font-medium text-[var(--text-h)] ring-1 ring-[var(--accent)]/35'
                          : 'text-[var(--text)] hover:bg-[var(--accent)]/10'
                    }`}
                  >
                    <span className="block truncate">{p.title || 'Untitled'}</span>
                    {hiddenByFilter && (
                      <span className="mt-0.5 block text-[10px] text-[var(--text-muted)]">
                        Not shown by current filters
                      </span>
                    )}
                    {p.tags.length > 0 && (
                      <span className="mt-0.5 block truncate font-mono text-[10px] text-[var(--text-muted)]">
                        {p.tags
                          .slice(0, 2)
                          .map((t) => `${t.key}=${t.value}`)
                          .join(' · ')}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="shrink-0 self-center rounded-lg px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--accent)]/15 hover:text-[var(--text-h)]"
                    title="Duplicate page (same keys, empty values)"
                    aria-label={`Duplicate ${p.title || 'Untitled'}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      duplicatePage(p.id)
                    }}
                  >
                    ⧉
                  </button>
                </li>
              )
            })}
            </ul>
          </>
        )}
      </nav>

      {selectedIds.size > 0 && (
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--panel)] p-2 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
          <p className="mb-2 text-center text-xs font-medium text-[var(--text-h)]">
            {selectedIds.size} selected
          </p>
          {bulkDeleteConfirmOpen ? (
            <div className="flex justify-center">
              <InlineConfirmDelete
                aria-label={`Confirm delete ${selectedIds.size} selected pages`}
                onCancel={() => setBulkDeleteConfirmOpen(false)}
                onConfirm={() => {
                  deletePages([...selectedIds])
                  clearSelection()
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                className="w-full rounded-lg border border-red-500/40 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10"
                onClick={() => setBulkDeleteConfirmOpen(true)}
              >
                Delete selected
              </button>
              <button
                type="button"
                className="w-full py-1 text-[10px] text-[var(--text-muted)] hover:underline"
                onClick={clearSelection}
              >
                Clear selection
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
