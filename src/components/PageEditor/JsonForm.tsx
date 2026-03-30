import { useEffect, useRef } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import type { PageFormValues } from './schema'

function ArrayItemsEditor({ index }: { index: number }) {
  const { register, control } = useFormContext<PageFormValues>()
  const { fields, append, remove } = useFieldArray({
    control,
    name: `fields.${index}.items` as never,
  })

  return (
    <div className="space-y-2">
      <span className="text-xs text-[var(--text-muted)]">Array items</span>
      <ul className="space-y-2">
        {fields.map((item, j) => (
          <li key={item.id} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-right font-mono text-xs text-[var(--text-muted)]">{j}</span>
            <input
              className="min-w-0 flex-1 rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 font-mono text-sm"
              placeholder="item"
              {...register(`fields.${index}.items.${j}` as const)}
            />
            <button
              type="button"
              className="shrink-0 rounded px-2 py-1 text-xs text-red-500 hover:bg-red-500/10"
              onClick={() => remove(j)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="rounded-md border border-dashed border-[var(--border)] px-2 py-1 text-xs text-[var(--accent)] hover:bg-[var(--accent)]/10"
        onClick={() => append('')}
      >
        + Add array item
      </button>
    </div>
  )
}

function FieldRow({
  index,
  onRemove,
  readOnlyStructure,
}: {
  index: number
  onRemove: () => void
  readOnlyStructure: boolean
}) {
  const { register, watch, setValue, getValues } = useFormContext<PageFormValues>()
  const kind = watch(`fields.${index}.kind`)
  const label = watch(`fields.${index}.label`) ?? ''
  const autoKey = label.trim().toLowerCase()
  const lastLabelRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    const key = getValues(`fields.${index}.key`) ?? ''
    const prev = lastLabelRef.current
    lastLabelRef.current = label

    if (prev === undefined) {
      if (key === '') {
        setValue(`fields.${index}.key`, autoKey, { shouldDirty: true })
      }
      return
    }

    const prevAuto = prev.trim().toLowerCase()
    if (key === '' || key === prevAuto) {
      setValue(`fields.${index}.key`, autoKey, { shouldDirty: true })
    }
  }, [label, autoKey, index, getValues, setValue])

  function setFieldKind(next: 'scalar' | 'array') {
    const current = watch(`fields.${index}`)
    if (current.kind === next) return
    if (next === 'array') {
      setValue(`fields.${index}`, {
        label: current.label,
        key: current.key,
        kind: 'array',
        items:
          current.kind === 'scalar' && current.value.trim()
            ? [current.value]
            : [''],
      })
    } else {
      setValue(`fields.${index}`, {
        label: current.label,
        key: current.key,
        kind: 'scalar',
        value: current.kind === 'array' ? (current.items?.[0] ?? '') : current.value,
      })
    }
  }

  return (
    <li className="space-y-3 rounded-lg border border-[var(--border)] p-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_minmax(9rem,auto)_auto]">
        <label className="block text-xs">
          <span className="text-[var(--text-muted)]">Label</span>
          <input
            className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 text-sm read-only:opacity-80"
            readOnly={readOnlyStructure}
            {...register(`fields.${index}.label`)}
          />
        </label>
        <label className="block text-xs">
          <span className="text-[var(--text-muted)]">Key</span>
          <input
            className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 font-mono text-sm read-only:opacity-80"
            readOnly={readOnlyStructure}
            {...register(`fields.${index}.key`)}
          />
        </label>
        <label className="block text-xs">
          <span className="text-[var(--text-muted)]">Value type</span>
          <select
            className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-70"
            value={kind}
            disabled={readOnlyStructure}
            onChange={(e) => setFieldKind(e.target.value as 'scalar' | 'array')}
          >
            <option value="scalar">String</option>
            <option value="array">Array of strings</option>
          </select>
        </label>
        <div className="flex items-end justify-end">
          {!readOnlyStructure && (
            <button type="button" className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-500/10" onClick={onRemove}>
              Remove field
            </button>
          )}
        </div>
      </div>

      {kind === 'scalar' ? (
        <label className="block text-xs">
          <span className="text-[var(--text-muted)]">Value</span>
          <input
            className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1.5 font-mono text-sm"
            {...register(`fields.${index}.value`)}
          />
        </label>
      ) : (
        <ArrayItemsEditor index={index} />
      )}
    </li>
  )
}

type JsonFormProps = {
  structureLocked?: boolean
}

export function JsonForm({ structureLocked = false }: JsonFormProps) {
  const { control } = useFormContext<PageFormValues>()
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'fields',
  })

  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 text-left">
      <h3 className="mb-3 text-sm font-semibold text-[var(--text-h)]">Fields</h3>
      {structureLocked && (
        <p className="mb-3 text-xs text-[var(--text-muted)]">
          This template has a fixed field layout. You can edit values only.
        </p>
      )}
      {fields.length === 0 ? (
        <p className="mb-3 text-sm text-[var(--text-muted)]">
          {structureLocked
            ? 'No fields yet. Save the page once with a template name to define the layout.'
            : 'No fields yet. Add key/value rows or array fields.'}
        </p>
      ) : (
        <ul className="mb-3 space-y-3">
          {fields.map((f, i) => (
            <FieldRow
              key={f.id}
              index={i}
              readOnlyStructure={structureLocked}
              onRemove={() => remove(i)}
            />
          ))}
        </ul>
      )}
      {!structureLocked && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg bg-[var(--accent)]/15 px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)]/25"
            onClick={() => append({ label: '', key: '', kind: 'scalar', value: '' })}
          >
            + String
          </button>
          <button
            type="button"
            className="rounded-lg bg-[var(--accent)]/15 px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)]/25"
            onClick={() => append({ label: '', key: '', kind: 'array', items: [''] })}
          >
            + Array
          </button>
        </div>
      )}
    </section>
  )
}
