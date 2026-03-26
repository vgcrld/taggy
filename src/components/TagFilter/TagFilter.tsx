import { useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { computeTagFacets } from '../../utils/tagUtils'

export function TagFilter() {
  const pages = useAppStore((s) => s.pages)
  const tagFilters = useAppStore((s) => s.tagFilters)
  const toggleTagFilterValue = useAppStore((s) => s.toggleTagFilterValue)
  const setTagFilterKeyToSingleValue = useAppStore((s) => s.setTagFilterKeyToSingleValue)
  const clearTagFilters = useAppStore((s) => s.clearTagFilters)

  const facets = useMemo(() => computeTagFacets(pages), [pages])
  const keys = useMemo(() => [...facets.keys()].sort((a, b) => a.localeCompare(b)), [facets])

  const activeCount = Object.values(tagFilters).reduce((n, arr) => n + arr.length, 0)

  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-l border-[var(--border)] bg-[var(--panel)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] p-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Tag filters</h2>
        {activeCount > 0 && (
          <button
            type="button"
            className="rounded-md px-2 py-1 text-xs text-[var(--accent)] hover:bg-[var(--accent)]/15"
            onClick={() => clearTagFilters()}
          >
            Clear ({activeCount})
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {keys.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-[var(--text-muted)]">
            Add tags to pages to enable faceted filters. Each key is a row of values.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {keys.map((key) => {
              const values = facets.get(key) ?? []
              const selected = tagFilters[key] ?? []
              return (
                <div
                  key={key}
                  className="flex w-full min-w-0 flex-col rounded-lg border border-[var(--border)] bg-[var(--input-bg)] p-2"
                >
                  <div className="mb-2 border-b border-[var(--border)] pb-1 font-mono text-xs font-semibold text-[var(--text-h)]">
                    {key}
                  </div>
                  <ul className="flex flex-col gap-1">
                    {values.map((value) => {
                      const isOn = selected.includes(value)
                      return (
                        <li key={value}>
                          <button
                            type="button"
                            onClick={(e) => {
                              if (e.ctrlKey || e.metaKey) {
                                toggleTagFilterValue(key, value)
                              } else {
                                setTagFilterKeyToSingleValue(key, value)
                              }
                            }}
                            className={`w-full rounded-md px-2 py-1.5 text-left font-mono text-xs transition ${
                              isOn
                                ? 'bg-[var(--accent)] text-white'
                                : 'hover:bg-[var(--accent)]/15'
                            }`}
                          >
                            {value}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </div>
        )}
      </div>
      <p className="border-t border-[var(--border)] p-2 text-[10px] leading-snug text-[var(--text-muted)]">
        One value per key; Ctrl/Cmd+click for OR within a key. Across keys: AND.
      </p>
    </aside>
  )
}
