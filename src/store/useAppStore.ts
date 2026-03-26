import { v4 as uuidv4 } from 'uuid'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Page, ViewMode } from '../types'
import { duplicatePageWithEmptyValues } from '../utils/duplicatePage'
import { normalizeAllPages, normalizeTagFiltersRecord, normalizeTags } from '../utils/normalizeTags'

function nowIso() {
  return new Date().toISOString()
}

export function createEmptyPage(overrides?: Partial<Page>): Page {
  const t = nowIso()
  return {
    id: uuidv4(),
    title: 'Untitled',
    fields: [],
    tags: [],
    createdAt: t,
    updatedAt: t,
    ...overrides,
  }
}

type AppStore = {
  pages: Page[]
  activePageId: string | null
  tagFilters: Record<string, string[]>
  viewMode: ViewMode

  addPage: () => string
  duplicatePage: (id: string) => string
  deletePage: (id: string) => void
  deletePages: (ids: string[]) => void
  updatePage: (id: string, partial: Partial<Omit<Page, 'id' | 'createdAt'>>) => void
  setActivePageId: (id: string | null) => void
  setTagFilters: (filters: Record<string, string[]>) => void
  toggleTagFilterValue: (key: string, value: string) => void
  setTagFilterKeyToSingleValue: (key: string, value: string) => void
  clearTagFilters: () => void
  setViewMode: (mode: ViewMode) => void
}

const seedPages: Page[] = [
  createEmptyPage({
    title: 'Welcome',
    fields: [
      {
        label: 'Note',
        key: 'note',
        kind: 'scalar',
        value: 'Edit pages on the left. Add tags and open the graph.',
      },
    ],
    tags: [
      { key: 'type', value: 'doc' },
      { key: 'status', value: 'draft' },
    ],
  }),
]

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      pages: seedPages,
      activePageId: seedPages[0]!.id,
      tagFilters: {},
      viewMode: 'editor',

      addPage: () => {
        const page = createEmptyPage()
        set((s) => ({
          pages: [...s.pages, page],
          activePageId: page.id,
          viewMode: 'editor',
        }))
        return page.id
      },

      duplicatePage: (id) => {
        const source = get().pages.find((p) => p.id === id)
        if (!source) return id
        const page = duplicatePageWithEmptyValues(source)
        set((s) => ({
          pages: [...s.pages, page],
          activePageId: page.id,
          viewMode: 'editor',
        }))
        return page.id
      },

      deletePage: (id) => {
        set((s) => {
          const pages = s.pages.filter((p) => p.id !== id)
          let activePageId = s.activePageId
          if (activePageId === id) {
            activePageId = pages[0]?.id ?? null
          }
          return { pages, activePageId }
        })
      },

      deletePages: (ids) => {
        const idSet = new Set(ids)
        if (idSet.size === 0) return
        set((s) => {
          const pages = s.pages.filter((p) => !idSet.has(p.id))
          let activePageId = s.activePageId
          if (activePageId && idSet.has(activePageId)) {
            activePageId = pages[0]?.id ?? null
          }
          return { pages, activePageId }
        })
      },

      updatePage: (id, partial) => {
        set((s) => ({
          pages: s.pages.map((p) => {
            if (p.id !== id) return p
            const next = { ...p, ...partial, updatedAt: nowIso() }
            if (partial.tags !== undefined) {
              next.tags = normalizeTags(partial.tags)
            }
            return next
          }),
        }))
      },

      setActivePageId: (activePageId) => set({ activePageId }),

      setTagFilters: (tagFilters) => set({ tagFilters }),

      toggleTagFilterValue: (key, value) => {
        set((s) => {
          const cur = s.tagFilters[key] ?? []
          const has = cur.includes(value)
          const next = has ? cur.filter((v) => v !== value) : [...cur, value]
          const tagFilters = { ...s.tagFilters }
          if (next.length === 0) delete tagFilters[key]
          else tagFilters[key] = next
          return { tagFilters }
        })
      },

      setTagFilterKeyToSingleValue: (key, value) => {
        set((s) => {
          const cur = s.tagFilters[key] ?? []
          const tagFilters = { ...s.tagFilters }
          if (cur.length === 1 && cur[0] === value) {
            delete tagFilters[key]
          } else {
            tagFilters[key] = [value]
          }
          return { tagFilters }
        })
      },

      clearTagFilters: () => set({ tagFilters: {} }),

      setViewMode: (viewMode) => set({ viewMode }),
    }),
    {
      name: 'taggy-storage',
      partialize: (s) => ({
        pages: s.pages,
        activePageId: s.activePageId,
        tagFilters: s.tagFilters,
        viewMode: s.viewMode,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<AppStore>
        const merged = { ...current, ...p }
        const rawPages = merged.pages?.length ? merged.pages : current.pages
        const pages = normalizeAllPages(rawPages)
        const { showImplicitEdges: _legacy, graphColorKey: _gc, ...rest } = merged as AppStore & {
          showImplicitEdges?: boolean
          graphColorKey?: string | null
        }
        void _legacy
        void _gc
        return {
          ...rest,
          pages,
          tagFilters: normalizeTagFiltersRecord(merged.tagFilters ?? {}),
          activePageId:
            merged.activePageId && pages.some((x) => x.id === merged.activePageId)
              ? merged.activePageId
              : pages[0]?.id ?? current.activePageId,
        }
      },
    },
  ),
)

export function getPageById(id: string | null): Page | undefined {
  if (!id) return undefined
  return useAppStore.getState().pages.find((p) => p.id === id)
}
