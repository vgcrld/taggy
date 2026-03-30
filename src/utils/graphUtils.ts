import type { Edge, Node } from '@xyflow/react'
import type { Page, PageNodeData } from '../types'
import { applyPageFilters, tagSignature, tagSummary } from './tagUtils'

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
  templateFilterNames: string[],
): Node<PageNodeData>[] {
  const visible = applyPageFilters(pages, tagFilters, templateFilterNames)

  return visible.map((page) => ({
    id: page.id,
    type: PAGE_NODE_TYPE,
    position: { x: 0, y: 0 },
    data: {
      pageId: page.id,
      title: page.title || 'Untitled',
      tags: page.tags,
      tagSummary: tagSummary(page.tags),
      color: NODE_ACCENT,
    },
  }))
}

/** Edges between every pair of visible pages that share a tag in `selectedSignatures` (one edge per unordered pair). */
export function buildSameTagPairEdges(
  visiblePages: Page[],
  selectedSignatures: ReadonlySet<string>,
): Edge[] {
  if (selectedSignatures.size === 0) return []

  const pairSeen = new Set<string>()
  const out: Edge[] = []

  for (const sig of selectedSignatures) {
    if (!sig) continue
    const ids = visiblePages
      .filter((p) => p.tags.some((t) => tagSignature(t) === sig))
      .map((p) => p.id)
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i]!
        const b = ids[j]!
        const lo = a < b ? a : b
        const hi = a < b ? b : a
        const pairKey = `${lo}\0${hi}`
        if (pairSeen.has(pairKey)) continue
        pairSeen.add(pairKey)
        out.push({
          id: `pair-${lo}-${hi}`,
          source: lo,
          target: hi,
          type: 'smoothstep',
          style: {
            stroke: strokeColorForTagSignature(sig),
            strokeWidth: 1.75,
          },
        })
      }
    }
  }

  return out
}

/** Deterministic hue 0–359 from tag signature (key+value identity). */
function hueFromTagSignature(sig: string): number {
  let h = 2166136261
  for (let i = 0; i < sig.length; i++) {
    h ^= sig.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h) % 360
}

/** Hue varies by tag; darker on light canvas, slightly lighter on dark (light-dark). */
function strokeColorForTagSignature(sig: string): string {
  const hue = hueFromTagSignature(sig)
  return `light-dark(hsl(${hue} 55% 34%), hsl(${hue} 58% 58%))`
}

export { PAGE_NODE_TYPE }
