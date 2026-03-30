import { v4 as uuidv4 } from 'uuid'
import type { Page, PageField } from '../types'
import { normalizeTags } from './normalizeTags'
import { normalizePageField } from './normalizePageField'

function fieldStructureEmpty(f: PageField): PageField {
  const n = normalizePageField(f)
  if (n.kind === 'scalar') {
    return { label: n.label, key: n.key, kind: 'scalar', value: '' }
  }
  return {
    label: n.label,
    key: n.key,
    kind: 'array',
    items: n.items.length ? n.items.map(() => '') : [''],
  }
}

/** New page: same field labels/keys/kinds and tag keys; empty values. */
export function duplicatePageWithEmptyValues(source: Page): Page {
  const t = new Date().toISOString()
  const title = source.title.trim()
  return {
    id: uuidv4(),
    title: title ? `Copy of ${title}` : 'Untitled',
    templateName: source.templateName ?? null,
    fields: source.fields.map(fieldStructureEmpty),
    tags: normalizeTags(source.tags.map(({ key }) => ({ key, value: '' }))),
    createdAt: t,
    updatedAt: t,
  }
}
