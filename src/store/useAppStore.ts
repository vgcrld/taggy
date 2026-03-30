import { v4 as uuidv4 } from 'uuid'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { FieldTemplateShape, Page, ViewMode } from '../types'
import { duplicatePageWithEmptyValues } from '../utils/duplicatePage'
import {
  coerceFieldsToTemplate,
  extractFieldShapes,
  instantiateFieldsFromShapes,
  normalizeTemplateName,
} from '../utils/fieldTemplate'
import { normalizePageField } from '../utils/normalizePageField'
import { normalizeTemplateFilterNames, UNTEMPLATED_FILTER } from '../utils/tagUtils'
import { normalizeAllPages, normalizeTagFiltersRecord, normalizeTags } from '../utils/normalizeTags'

function nowIso() {
  return new Date().toISOString()
}

export function createEmptyPage(overrides?: Partial<Page>): Page {
  const t = nowIso()
  return {
    id: uuidv4(),
    title: 'Untitled',
    templateName: null,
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
  /** OR within list; includes `__untemplated` for pages with no template. */
  templateFilterNames: string[]
  viewMode: ViewMode
  /** Shared field layouts per normalized template name. */
  fieldTemplates: Record<string, { fields: FieldTemplateShape[] }>
  /** New pages use this template when set and a definition exists. */
  defaultTemplateName: string | null

  addPage: () => string
  duplicatePage: (id: string) => string
  deletePage: (id: string) => void
  deletePages: (ids: string[]) => void
  updatePage: (id: string, partial: Partial<Omit<Page, 'id' | 'createdAt'>>) => void
  setActivePageId: (id: string | null) => void
  setTagFilters: (filters: Record<string, string[]>) => void
  toggleTagFilterValue: (key: string, value: string) => void
  setTagFilterKeyToSingleValue: (key: string, value: string) => void
  toggleTemplateFilterValue: (name: string) => void
  setTemplateFilterToSingleValue: (name: string) => void
  clearTagFilters: () => void
  setViewMode: (mode: ViewMode) => void
  setDefaultTemplateName: (name: string | null) => void
}

const seedPages: Page[] = [
  createEmptyPage({
    title: 'Welcome',
    templateName: null,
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
      templateFilterNames: [],
      viewMode: 'editor',
      fieldTemplates: {},
      defaultTemplateName: null,

      addPage: () => {
        const { defaultTemplateName, fieldTemplates } = get()
        const tn = normalizeTemplateName(defaultTemplateName)
        const page = createEmptyPage(
          tn && fieldTemplates[tn]
            ? {
                templateName: tn,
                fields: instantiateFieldsFromShapes(fieldTemplates[tn].fields),
              }
            : { templateName: null },
        )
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
        set((s) => {
          const fieldTemplates = { ...s.fieldTemplates }
          const pages = s.pages.map((p) => {
            if (p.id !== id) return p

            const prevTn = normalizeTemplateName(p.templateName)
            const tn =
              partial.templateName !== undefined
                ? normalizeTemplateName(partial.templateName)
                : prevTn

            const next: Page = {
              ...p,
              ...partial,
              templateName: tn,
              updatedAt: nowIso(),
            }
            if (partial.tags !== undefined) {
              next.tags = normalizeTags(partial.tags)
            }

            const fieldsInPartial = partial.fields !== undefined
            const templateInPartial = partial.templateName !== undefined

            if (!tn) {
              if (fieldsInPartial) {
                next.fields = partial.fields!.map(normalizePageField)
              }
              return next
            }

            const reg = fieldTemplates[tn]
            if (reg) {
              if (fieldsInPartial || templateInPartial) {
                next.fields = coerceFieldsToTemplate(
                  reg.fields,
                  (partial.fields ?? p.fields).map(normalizePageField),
                )
              }
            } else {
              if (fieldsInPartial) {
                next.fields = partial.fields!.map(normalizePageField)
                fieldTemplates[tn] = { fields: extractFieldShapes(next.fields) }
              } else if (templateInPartial) {
                next.fields = p.fields.map(normalizePageField)
                fieldTemplates[tn] = { fields: extractFieldShapes(next.fields) }
              }
            }

            return next
          })
          return { pages, fieldTemplates }
        })
      },

      setDefaultTemplateName: (name) => {
        set({ defaultTemplateName: normalizeTemplateName(name) })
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

      toggleTemplateFilterValue: (name) => {
        const n =
          name === UNTEMPLATED_FILTER ? UNTEMPLATED_FILTER : normalizeTemplateName(name)
        if (!n) return
        set((s) => {
          const cur = s.templateFilterNames
          const has = cur.includes(n)
          const next = has ? cur.filter((x) => x !== n) : [...cur, n]
          return { templateFilterNames: next }
        })
      },

      setTemplateFilterToSingleValue: (name) => {
        const n =
          name === UNTEMPLATED_FILTER ? UNTEMPLATED_FILTER : normalizeTemplateName(name)
        if (!n) return
        set((s) => {
          const cur = s.templateFilterNames
          if (cur.length === 1 && cur[0] === n) {
            return { templateFilterNames: [] }
          }
          return { templateFilterNames: [n] }
        })
      },

      clearTagFilters: () => set({ tagFilters: {}, templateFilterNames: [] }),

      setViewMode: (viewMode) => set({ viewMode }),
    }),
    {
      name: 'taggy-storage',
      partialize: (s) => ({
        pages: s.pages,
        activePageId: s.activePageId,
        tagFilters: s.tagFilters,
        templateFilterNames: s.templateFilterNames,
        viewMode: s.viewMode,
        fieldTemplates: s.fieldTemplates,
        defaultTemplateName: s.defaultTemplateName,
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
        const mergedTemplates = (merged as Partial<AppStore>).fieldTemplates ?? {}
        const fieldTemplates: Record<string, { fields: FieldTemplateShape[] }> = {}
        for (const [k, v] of Object.entries(mergedTemplates)) {
          const nk = normalizeTemplateName(k)
          if (!nk || !v?.fields?.length) continue
          fieldTemplates[nk] = { fields: v.fields }
        }

        return {
          ...rest,
          pages,
          fieldTemplates: { ...(current.fieldTemplates ?? {}), ...fieldTemplates },
          defaultTemplateName: normalizeTemplateName(
            (merged as Partial<AppStore>).defaultTemplateName ?? null,
          ),
          tagFilters: normalizeTagFiltersRecord(merged.tagFilters ?? {}),
          templateFilterNames: normalizeTemplateFilterNames(
            (merged as Partial<AppStore>).templateFilterNames,
          ),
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
