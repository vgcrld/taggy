export interface Tag {
  key: string
  value: string
}

/** Scalar string value, or an array of strings (stored as JSON array). */
export type PageField =
  | { label: string; key: string; kind: 'scalar'; value: string }
  | { label: string; key: string; kind: 'array'; items: string[] }

export interface Page {
  id: string
  title: string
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
  tagSummary: string
  color: string
}
