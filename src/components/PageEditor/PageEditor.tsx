import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { useAppStore } from '../../store/useAppStore'
import type { Page } from '../../types'
import { normalizeTemplateName } from '../../utils/fieldTemplate'
import { documentFromPageFields, normalizePageField } from '../../utils/normalizePageField'
import { InlineConfirmDelete } from '../InlineConfirmDelete'
import { JsonForm } from './JsonForm'
import { type PageFormValues, pageFormSchema } from './schema'
import { TagEditor } from './TagEditor'

function pageToFormValues(page: Page): PageFormValues {
  return {
    title: page.title,
    templateName: page.templateName ?? '',
    fields: page.fields.length ? page.fields.map(normalizePageField) : [],
    tags: page.tags.length ? page.tags : [],
  }
}

type Props = {
  page: Page
}

export function PageEditor({ page }: Props) {
  const updatePage = useAppStore((s) => s.updatePage)
  const deletePage = useAppStore((s) => s.deletePage)
  const duplicatePage = useAppStore((s) => s.duplicatePage)
  const pages = useAppStore((s) => s.pages)
  const fieldTemplates = useAppStore((s) => s.fieldTemplates)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  const methods = useForm<PageFormValues>({
    resolver: zodResolver(pageFormSchema),
    defaultValues: pageToFormValues(page),
    mode: 'onChange',
  })

  const { control } = methods
  const templateNameWatch = useWatch({ control, name: 'templateName' })
  const templateNameForLock =
    typeof templateNameWatch === 'string' ? templateNameWatch : page.templateName ?? ''
  const lockedTn = normalizeTemplateName(templateNameForLock)
  const structureLocked = Boolean(lockedTn && fieldTemplates[lockedTn]?.fields?.length)
  // Sync with initial page only. Do not reset when `page` updates from the store after save — that remounts fields and steals focus.
  // Switching pages remounts this component (`key={page.id}` in App), so defaultValues stay correct.
  const lastSerialized = useRef(JSON.stringify(pageToFormValues(page)))

  const watched = useWatch({ control })
  const serializedWatch = watched !== undefined ? JSON.stringify(watched) : undefined

  const getValues = methods.getValues

  useEffect(() => {
    if (serializedWatch === undefined) return
    if (serializedWatch === lastSerialized.current) return

    const t = window.setTimeout(() => {
      lastSerialized.current = serializedWatch
      const values = getValues()
      updatePage(page.id, {
        title: values.title,
        templateName: values.templateName?.trim()
          ? normalizeTemplateName(values.templateName)
          : null,
        fields: values.fields,
        tags: values.tags,
      })
    }, 300)

    return () => window.clearTimeout(t)
  }, [serializedWatch, page.id, updatePage, getValues])

  return (
    <FormProvider {...methods}>
      <div className="mx-auto max-w-3xl space-y-6 p-4 text-left">
        <header className="border-b border-[var(--border)] pb-4">
          <label className="block text-xs font-medium text-[var(--text-muted)]">Title</label>
          <input
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-lg font-semibold text-[var(--text-h)]"
            {...methods.register('title')}
          />
          {methods.formState.errors.title && (
            <p className="mt-1 text-xs text-red-500">{methods.formState.errors.title.message}</p>
          )}
          <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">
            id: {page.id} · updated {new Date(page.updatedAt).toLocaleString()}
          </p>
          <div className="mt-4">
            <label className="block text-xs font-medium text-[var(--text-muted)]" htmlFor="page-template-name">
              Template name
            </label>
            <input
              id="page-template-name"
              className="mt-1 w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 font-mono text-sm text-[var(--text-h)]"
              placeholder="None — fields are free-form"
              list="page-template-suggestions"
              {...methods.register('templateName')}
            />
            <datalist id="page-template-suggestions">
              {Object.keys(fieldTemplates)
                .sort((a, b) => a.localeCompare(b))
                .map((name) => (
                  <option key={name} value={name} />
                ))}
            </datalist>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Same name shares one field layout across documents. Tags stay independent. Clear the name for
              a free-form page.
            </p>
          </div>
        </header>

        <JsonForm structureLocked={structureLocked} />
        <TagEditor />

        <div
          className={`flex flex-wrap gap-2 border-t border-[var(--border)] pt-4 ${
            deleteConfirmOpen ? 'flex-col items-stretch' : 'items-center justify-end'
          }`}
        >
          <button
            type="button"
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--accent)]/10"
            onClick={() => duplicatePage(page.id)}
          >
            Duplicate page
          </button>
          <button
            type="button"
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--accent)]/10"
            onClick={() => {
              const raw = {
                title: page.title,
                templateName: page.templateName,
                document: documentFromPageFields(page.fields),
                fields: page.fields,
                tags: page.tags,
                createdAt: page.createdAt,
                updatedAt: page.updatedAt,
              }
              void navigator.clipboard.writeText(JSON.stringify(raw, null, 2))
            }}
          >
            Copy JSON
          </button>
          {deleteConfirmOpen ? (
            <div className="flex w-full justify-end">
              <InlineConfirmDelete
                aria-label="Confirm delete this page"
                onCancel={() => setDeleteConfirmOpen(false)}
                onConfirm={() => {
                  if (pages.length <= 1) return
                  deletePage(page.id)
                  setDeleteConfirmOpen(false)
                }}
              />
            </div>
          ) : (
            <button
              type="button"
              className="rounded-lg border border-red-500/40 px-3 py-2 text-sm text-red-500 hover:bg-red-500/10"
              onClick={() => {
                if (pages.length <= 1) return
                setDeleteConfirmOpen(true)
              }}
              disabled={pages.length <= 1}
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </FormProvider>
  )
}
