import type { Page, Tag } from '../types'
import { normalizeTemplateName } from './fieldTemplate'

export function normalizeTagKey(s: string): string {
  return s.trim().toLowerCase()
}

export function normalizeTagValue(s: string): string {
  return s.trim().toLowerCase()
}

export function normalizeTag(t: Tag): Tag {
  return { key: normalizeTagKey(t.key), value: normalizeTagValue(t.value) }
}

/** Trim + lowercase keys and values; drop rows with empty keys. */
export function normalizeTags(tags: Tag[]): Tag[] {
  return tags.map(normalizeTag).filter((t) => t.key)
}

/** Normalize persisted filter keys/values to lowercase. */
export function normalizeTagFiltersRecord(f: Record<string, string[]>): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [k, vals] of Object.entries(f)) {
    const nk = normalizeTagKey(k)
    if (!nk) continue
    out[nk] = [...new Set((vals ?? []).map((v) => normalizeTagValue(v)))].filter(Boolean)
  }
  return out
}

/** Migrate stored pages: strip legacy `links`, normalize tags and template names. */
export function normalizeAllPages(pages: Page[]): Page[] {
  return pages.map((p) => {
    const { links, ...rest } = p as Page & { links?: string[] }
    void links
    const rawTn = (rest as Page).templateName
    const templateName =
      rawTn !== undefined && rawTn !== null && String(rawTn).trim() !== ''
        ? normalizeTemplateName(String(rawTn))
        : null
    return { ...rest, templateName, tags: normalizeTags(rest.tags) }
  })
}
