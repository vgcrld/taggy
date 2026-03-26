import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import type { PageNodeData } from '../../types'

export function PageNode({ data }: NodeProps<Node<PageNodeData>>) {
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
      <div className="mt-1 truncate font-mono text-[10px] text-[var(--text-muted)]">
        {data.tagSummary || '—'}
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !bg-[var(--border)]" />
    </div>
  )
}
