import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import type { PageNodeData } from '../../types'
import { normalizeTagKey, normalizeTagValue } from '../../utils/normalizeTags'
import { tagSignature } from '../../utils/tagUtils'
import { useGraphTagSelection } from './GraphTagSelectionContext'

export function PageNode({ data }: NodeProps<Node<PageNodeData>>) {
  const { selectedTagSignatures, onTagChipInteraction } = useGraphTagSelection()
  const displayTags = data.tags.filter((t) => normalizeTagKey(t.key))

  return (
    <div
      className="max-w-[220px] min-w-[160px] rounded-lg border-2 px-3 py-2 shadow-md"
      style={{
        borderColor: data.color,
        backgroundColor: 'var(--panel)',
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${data.color} 35%, transparent)`,
      }}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !bg-[var(--border)]" />
      <div className="truncate text-sm font-semibold text-[var(--text-h)]">{data.title}</div>
      <div className="mt-1 flex flex-wrap gap-1">
        {displayTags.length === 0 ? (
          <span className="font-mono text-[10px] text-[var(--text-muted)]">—</span>
        ) : (
          displayTags.map((tag, i) => {
            const sig = tagSignature(tag)
            const selected = Boolean(sig && selectedTagSignatures.has(sig))
            const label = `${normalizeTagKey(tag.key)}=${normalizeTagValue(tag.value)}`
            return (
              <button
                key={`${sig}-${i}`}
                type="button"
                className={`nodrag max-w-full truncate rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text-h)] ring-1 ring-[var(--accent)]/40'
                    : 'border-[var(--border)] bg-[var(--input-bg)] text-[var(--text-muted)] hover:bg-[var(--accent)]/10'
                }`}
                title="Click to show links for this tag; Ctrl/Cmd-click to add or remove"
                onPointerDown={(e) => {
                  e.stopPropagation()
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  onTagChipInteraction(e, tag)
                }}
              >
                {label}
              </button>
            )
          })
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !bg-[var(--border)]" />
    </div>
  )
}
