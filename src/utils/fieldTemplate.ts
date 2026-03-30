import type { FieldTemplateShape, PageField } from '../types'
import { normalizePageField } from './normalizePageField'

export function normalizeTemplateName(raw: string | null | undefined): string | null {
  if (raw == null) return null
  const t = raw.trim().toLowerCase()
  return t || null
}

export function normalizeFieldKey(key: string): string {
  return key.trim().toLowerCase()
}

/** Structure-only rows for the template registry (keys normalized). */
export function extractFieldShapes(fields: PageField[]): FieldTemplateShape[] {
  return fields.map(normalizePageField).map((f) => ({
    label: f.label,
    key: normalizeFieldKey(f.key),
    kind: f.kind,
  }))
}

/** Empty values, template order and labels. */
export function instantiateFieldsFromShapes(shapes: FieldTemplateShape[]): PageField[] {
  return shapes.map((s) =>
    s.kind === 'scalar'
      ? { label: s.label, key: s.key, kind: 'scalar', value: '' }
      : { label: s.label, key: s.key, kind: 'array', items: [''] },
  )
}

/** Force page fields to match template: same order/labels/keys/kinds; values merged by key. */
export function coerceFieldsToTemplate(shapes: FieldTemplateShape[], fields: PageField[]): PageField[] {
  const byKey = new Map<string, PageField>()
  for (const f of fields) {
    const n = normalizePageField(f)
    const k = normalizeFieldKey(n.key)
    if (k) byKey.set(k, n)
  }

  return shapes.map((shape) => {
    const k = shape.key
    const existing = byKey.get(k)
    if (shape.kind === 'scalar') {
      return {
        label: shape.label,
        key: k,
        kind: 'scalar',
        value: existing?.kind === 'scalar' ? existing.value : '',
      }
    }
    return {
      label: shape.label,
      key: k,
      kind: 'array',
      items:
        existing?.kind === 'array' && existing.items.length > 0
          ? existing.items.map((x) => String(x ?? ''))
          : [''],
    }
  })
}
