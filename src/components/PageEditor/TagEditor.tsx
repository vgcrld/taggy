import { useCallback, useEffect, useMemo, useState } from 'react'
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form'
import { useAppStore } from '../../store/useAppStore'
import { normalizeTagKey, normalizeTagValue } from '../../utils/normalizeTags'
import {
  appendTagIfAbsent,
  computeTagFacets,
  computeTagKeys,
  pagesMatchingVisibleFilter,
} from '../../utils/tagUtils'
import type { PageFormValues } from './schema'

function valueOptionsForKey(
  facets: Map<string, string[]>,
  watchedTags: { key: string; value: string }[],
  keyTrimmed: string,
  currentValue: string,
): string[] {
  const fk = normalizeTagKey(keyTrimmed)
  const fromStore = facets.get(fk) ?? []
  const set = new Set(fromStore)
  for (const t of watchedTags) {
    if (normalizeTagKey(t.key) === fk) {
      const v = normalizeTagValue(t.value)
      if (v) set.add(v)
    }
  }
  const cur = normalizeTagValue(currentValue)
  if (cur) set.add(cur)
  return [...set].sort((a, b) => a.localeCompare(b))
}

type AddTagMode = 'this-document' | 'all-documents' | 'all-unfiltered-documents'

export function TagEditor() {
  const pages = useAppStore((s) => s.pages)
  const tagFilters = useAppStore((s) => s.tagFilters)
  const templateFilterNames = useAppStore((s) => s.templateFilterNames)
  const updatePage = useAppStore((s) => s.updatePage)
  const { register, control } = useFormContext<PageFormValues>()
  const [addTagMode, setAddTagMode] = useState<AddTagMode>('this-document')
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkTarget, setBulkTarget] = useState<'all-documents' | 'all-unfiltered-documents' | null>(null)
  const [bulkKey, setBulkKey] = useState('')
  const [bulkValue, setBulkValue] = useState('')
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'tags',
  })

  const facets = useMemo(() => computeTagFacets(pages), [pages])
  const watchedTags = useWatch({ control, name: 'tags' }) ?? []
  const tagsKey = JSON.stringify(watchedTags)

  const keySuggestions = useMemo(() => {
    const fromStore = computeTagKeys(pages)
    const fromForm = (JSON.parse(tagsKey) as { key: string }[])
      .map((t) => normalizeTagKey(t.key))
      .filter(Boolean)
    return [...new Set([...fromStore, ...fromForm])].sort((a, b) => a.localeCompare(b))
  }, [pages, tagsKey])

  const applyTagBulk = useCallback(() => {
    const key = normalizeTagKey(bulkKey)
    const value = normalizeTagValue(bulkValue)
    if (!key || !bulkTarget) return
    const targets =
      bulkTarget === 'all-documents'
        ? pages
        : pagesMatchingVisibleFilter(pages, tagFilters, templateFilterNames)
    for (const p of targets) {
      const next = appendTagIfAbsent(p.tags, { key, value })
      if (next !== p.tags) {
        updatePage(p.id, { tags: next })
      }
    }
    setBulkOpen(false)
    setBulkTarget(null)
    setBulkKey('')
    setBulkValue('')
  }, [bulkKey, bulkValue, bulkTarget, pages, tagFilters, templateFilterNames, updatePage])

  const onAddTagClick = () => {
    if (addTagMode === 'this-document') {
      append({ key: '', value: '' })
      return
    }
    setBulkTarget(addTagMode === 'all-documents' ? 'all-documents' : 'all-unfiltered-documents')
    setBulkOpen(true)
  }

  const closeBulk = useCallback(() => {
    setBulkOpen(false)
    setBulkTarget(null)
    setBulkKey('')
    setBulkValue('')
  }, [])

  useEffect(() => {
    if (!bulkOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBulk()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [bulkOpen, closeBulk])

  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 text-left">
      <h3 className="mb-3 text-sm font-semibold text-[var(--text-h)]">Tags (key = value)</h3>
      {fields.length === 0 ? (
        <p className="mb-3 text-sm text-[var(--text-muted)]">No tags. Tags power filters and graph coloring.</p>
      ) : (
        <ul className="mb-3 space-y-2">
          {fields.map((f, i) => {
            const keyTrim = normalizeTagKey(watchedTags[i]?.key ?? '')
            const valueStr = watchedTags[i]?.value ?? ''
            const valueOptions = valueOptionsForKey(facets, watchedTags, keyTrim, valueStr)
            return (
              <li key={f.id} className="flex flex-wrap items-end gap-2">
                <label className="min-w-[120px] flex-1 text-xs">
                  <span className="text-[var(--text-muted)]">Key</span>
                  <input
                    className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 font-mono text-sm"
                    placeholder="e.g. status"
                    list={`tag-key-${f.id}`}
                    autoComplete="off"
                    {...register(`tags.${i}.key`, {
                      setValueAs: (v) => normalizeTagKey(String(v ?? '')),
                    })}
                  />
                  <datalist id={`tag-key-${f.id}`}>
                    {keySuggestions.map((k) => (
                      <option key={k} value={k} />
                    ))}
                  </datalist>
                </label>
                <span className="pb-2 text-[var(--text-muted)]" aria-hidden>
                  =
                </span>
                <label className="min-w-[120px] flex-1 text-xs">
                  <span className="text-[var(--text-muted)]">Value</span>
                  <input
                    className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 font-mono text-sm"
                    placeholder={keyTrim ? 'pick or type a value' : 'set key first'}
                    list={keyTrim ? `tag-val-${f.id}` : undefined}
                    autoComplete="off"
                    {...register(`tags.${i}.value`, {
                      setValueAs: (v) => normalizeTagValue(String(v ?? '')),
                    })}
                  />
                  {keyTrim ? (
                    <datalist id={`tag-val-${f.id}`}>
                      {valueOptions.map((v) => (
                        <option key={v} value={v} />
                      ))}
                    </datalist>
                  ) : null}
                </label>
                <button
                  type="button"
                  className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-500/10"
                  onClick={() => remove(i)}
                >
                  Remove
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="rounded-lg bg-[var(--accent)]/15 px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)]/25"
          onClick={onAddTagClick}
        >
          + Tag
        </button>
        <select
          className="rounded-md border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1 text-xs text-[var(--text-h)]"
          value={addTagMode}
          onChange={(e) => setAddTagMode(e.target.value as AddTagMode)}
          aria-label="Tag scope"
        >
          <option value="this-document">This Document</option>
          <option value="all-documents">All Documents</option>
          <option value="all-unfiltered-documents">All Unfiltered Documents</option>
        </select>
      </div>

      {bulkOpen && bulkTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onClick={closeBulk}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-tag-title"
            className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 id="bulk-tag-title" className="mb-3 text-sm font-semibold text-[var(--text-h)]">
              {bulkTarget === 'all-documents' ? 'Add tag to all documents' : 'Add tag to all unfiltered documents'}
            </h4>
            <p className="mb-3 text-xs text-[var(--text-muted)]">
              {bulkTarget === 'all-documents'
                ? 'Every page in the workspace.'
                : 'Pages that match the current tag filters. If no page would match, every page is included (same fallback as the sidebar).'}
            </p>
            <label className="mb-2 block text-xs">
              <span className="text-[var(--text-muted)]">Key</span>
              <input
                className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 font-mono text-sm"
                value={bulkKey}
                onChange={(e) => setBulkKey(e.target.value)}
                autoComplete="off"
                autoFocus
              />
            </label>
            <label className="mb-4 block text-xs">
              <span className="text-[var(--text-muted)]">Value</span>
              <input
                className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 font-mono text-sm"
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                autoComplete="off"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    applyTagBulk()
                  }
                }}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs hover:bg-[var(--accent)]/10"
                onClick={closeBulk}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40"
                disabled={!normalizeTagKey(bulkKey)}
                onClick={() => applyTagBulk()}
              >
                Add tags
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
