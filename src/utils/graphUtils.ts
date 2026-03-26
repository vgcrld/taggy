import type { Node } from '@xyflow/react'
import type { Page, PageNodeData } from '../types'
import { filterPagesByTags, tagSummary } from './tagUtils'

const PAGE_NODE_TYPE = 'pageNode'

/** Border accent for all graph nodes (no per-tag coloring). */
const NODE_ACCENT = 'hsl(220 14% 46%)'

/** Simple grid layout so nodes are not stacked at (0,0). */
export function layoutGrid(
  nodes: Node<PageNodeData>[],
  cellW = 260,
  cellH = 150,
): Node<PageNodeData>[] {
  const n = nodes.length
  const cols = Math.max(1, Math.ceil(Math.sqrt(n)))
  return nodes.map((node, i) => ({
    ...node,
    position: {
      x: (i % cols) * cellW,
      y: Math.floor(i / cols) * cellH,
    },
  }))
}

export function buildGraphNodes(
  pages: Page[],
  tagFilters: Record<string, string[]>,
): Node<PageNodeData>[] {
  const visible = filterPagesByTags(pages, tagFilters)

  return visible.map((page) => ({
    id: page.id,
    type: PAGE_NODE_TYPE,
    position: { x: 0, y: 0 },
    data: {
      pageId: page.id,
      title: page.title || 'Untitled',
      tagSummary: tagSummary(page.tags),
      color: NODE_ACCENT,
    },
  }))
}

export { PAGE_NODE_TYPE }
