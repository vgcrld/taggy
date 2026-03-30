export interface Tag {
  key: string
  value: string
}

/** Scalar string value, or an array of strings (stored as JSON array). */
export type PageField =
  | { label: string; key: string; kind: 'scalar'; value: string }
  | { label: string; key: string; kind: 'array'; items: string[] }

/** Field layout for a named template (keys normalized lowercase). */
export type FieldTemplateShape = {
  label: string
  key: string
  kind: 'scalar' | 'array'
}

export interface Page {
  id: string
  title: string
  /** When set, field rows must match the shared template for this name (tags are independent). */
  templateName: string | null
  fields: PageField[]
  tags: Tag[]
  createdAt: string
  updatedAt: string
}

export type ViewMode = 'editor' | 'graph'

export interface AppState {
  pages: Page[]
  activePageId: string | null
  tagFilters: Record<string, string[]>
  viewMode: ViewMode
}

export type PageNodeData = {
  pageId: string
  title: string
  tags: Tag[]
  tagSummary: string
  color: string
}
