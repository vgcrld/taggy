import type { PageField } from '../types'

/** Merge field rows into a single JSON object (last duplicate key wins). */
export function documentFromPageFields(fields: PageField[]): Record<string, string | string[]> {
  const doc: Record<string, string | string[]> = {}
  for (const raw of fields) {
    const f = normalizePageField(raw)
    const k = f.key.trim()
    if (!k) continue
    if (f.kind === 'scalar') doc[k] = f.value
    else doc[k] = [...f.items]
  }
  return doc
}

/** Migrate legacy `{ label, key, value }` rows and normalize stored shapes. */
export function normalizePageField(raw: unknown): PageField {
  if (raw && typeof raw === 'object' && 'kind' in raw) {
    const r = raw as Record<string, unknown>
    if (r.kind === 'array') {
      const items = Array.isArray(r.items) ? r.items.map((x) => String(x ?? '')) : ['']
      return {
        label: String(r.label ?? ''),
        key: String(r.key ?? ''),
        kind: 'array',
        items: items.length ? items : [''],
      }
    }
    if (r.kind === 'scalar') {
      return {
        label: String(r.label ?? ''),
        key: String(r.key ?? ''),
        kind: 'scalar',
        value: String(r.value ?? ''),
      }
    }
  }
  const r = raw as { label?: string; key?: string; value?: string }
  return {
    label: r.label ?? '',
    key: r.key ?? '',
    kind: 'scalar',
    value: r.value ?? '',
  }
}
