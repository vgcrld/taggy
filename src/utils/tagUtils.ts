import type { Page, Tag } from '../types'
import { normalizeTag, normalizeTagKey, normalizeTagValue } from './normalizeTags'

/** Append a tag if the same key+value is not already present. */
export function appendTagIfAbsent(tags: Tag[], add: Tag): Tag[] {
  const n = normalizeTag(add)
  if (!n.key) return tags
  const exists = tags.some(
    (t) => normalizeTagKey(t.key) === n.key && normalizeTagValue(t.value) === n.value,
  )
  if (exists) return tags
  return [...tags, n]
}

/** Unique tag keys → sorted unique values (facets). */
export function computeTagFacets(pages: Page[]): Map<string, string[]> {
  const map = new Map<string, Set<string>>()
  for (const page of pages) {
    for (const { key, value } of page.tags) {
      const k = normalizeTagKey(key)
      if (!k) continue
      const v = normalizeTagValue(value)
      if (!map.has(k)) map.set(k, new Set())
      map.get(k)!.add(v)
    }
  }
  const out = new Map<string, string[]>()
  for (const [k, set] of map) {
    out.set(k, [...set].sort((a, b) => a.localeCompare(b)))
  }
  return out
}

/** Sorted unique tag keys seen across pages (for key-field suggestions). */
export function computeTagKeys(pages: Page[]): string[] {
  return [...computeTagFacets(pages).keys()].sort((a, b) => a.localeCompare(b))
}

function pageMatchesTagFilters(
  page: Page,
  tagFilters: Record<string, string[]>,
): boolean {
  const keys = Object.keys(tagFilters).filter((k) => tagFilters[k]?.length)
  if (keys.length === 0) return true

  const fkNorm = (k: string) => normalizeTagKey(k)
  for (const filterKey of keys) {
    const selected = tagFilters[filterKey]!.map((v) => normalizeTagValue(v))
    const fk = fkNorm(filterKey)
    const pageValues = page.tags
      .filter((t) => normalizeTagKey(t.key) === fk)
      .map((t) => normalizeTagValue(t.value))
    const match = selected.some((sv) => pageValues.includes(sv))
    if (!match) return false
  }
  return true
}

export function filterPagesByTags(
  pages: Page[],
  tagFilters: Record<string, string[]>,
): Page[] {
  return pages.filter((p) => pageMatchesTagFilters(p, tagFilters))
}

/**
 * Pages that match the current tag filters; if filters exclude every page, returns all pages
 * (same fallback as the sidebar list when no row would match).
 */
export function pagesMatchingVisibleFilter(
  pages: Page[],
  tagFilters: Record<string, string[]>,
): Page[] {
  const f = filterPagesByTags(pages, tagFilters)
  if (pages.length === 0) return []
  if (f.length === 0) {
    const hasActiveFilters = Object.keys(tagFilters).some((k) => (tagFilters[k]?.length ?? 0) > 0)
    if (hasActiveFilters) return pages
  }
  return f.length > 0 ? f : pages
}

export function tagsToRecord(tags: Tag[]): Record<string, string> {
  const r: Record<string, string> = {}
  for (const t of tags) {
    const k = normalizeTagKey(t.key)
    if (k) r[k] = normalizeTagValue(t.value)
  }
  return r
}

export function tagSummary(tags: Tag[], max = 3): string {
  const parts = tags
    .filter((t) => normalizeTagKey(t.key))
    .slice(0, max)
    .map((t) => `${normalizeTagKey(t.key)}=${normalizeTagValue(t.value)}`)
  const more = tags.length > max ? ` +${tags.length - max}` : ''
  return parts.join(', ') + more
}
