type Props = {
  onConfirm: () => void
  onCancel: () => void
  /** For screen readers only */
  'aria-label'?: string
}

export function InlineConfirmDelete({ onConfirm, onCancel, 'aria-label': ariaLabel }: Props) {
  return (
    <div
      className="inline-flex items-center justify-end gap-1 rounded-lg border border-red-500/30 bg-red-500/5 p-1.5"
      role="alert"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--accent)]/15 hover:text-[var(--text-h)]"
        onClick={onCancel}
        aria-label="Cancel"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        className="flex h-8 w-8 items-center justify-center rounded-md bg-red-600 text-white hover:bg-red-700"
        onClick={onConfirm}
        aria-label="Confirm delete"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  )
}
