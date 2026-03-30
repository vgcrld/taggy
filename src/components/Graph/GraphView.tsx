import {
  applyNodeChanges,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type NodeChange,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import type { PageNodeData } from '../../types'
import { useAppStore } from '../../store/useAppStore'
import {
  buildGraphNodes,
  buildSameTagPairEdges,
  layoutGrid,
  PAGE_NODE_TYPE,
} from '../../utils/graphUtils'
import { applyPageFilters } from '../../utils/tagUtils'
import { GraphTagSelectionProvider, useGraphTagSelection } from './GraphTagSelectionContext'
import { PageNode } from './PageNode'

const nodeTypes = { [PAGE_NODE_TYPE]: PageNode }

function GraphCanvas() {
  const pages = useAppStore((s) => s.pages)
  const tagFilters = useAppStore((s) => s.tagFilters)
  const templateFilterNames = useAppStore((s) => s.templateFilterNames)
  const setActivePageId = useAppStore((s) => s.setActivePageId)
  const setViewMode = useAppStore((s) => s.setViewMode)

  const { selectedTagSignatures, clearTagSelection } = useGraphTagSelection()

  const { fitView } = useReactFlow()

  const visiblePages = useMemo(
    () => applyPageFilters(pages, tagFilters, templateFilterNames),
    [pages, tagFilters, templateFilterNames],
  )

  const edges = useMemo(
    () => buildSameTagPairEdges(visiblePages, selectedTagSignatures),
    [visiblePages, selectedTagSignatures],
  )

  const built = useMemo(() => {
    const raw = buildGraphNodes(pages, tagFilters, templateFilterNames)
    return { nodes: layoutGrid(raw) }
  }, [pages, tagFilters, templateFilterNames])

  const [nodes, setNodes] = useState<Node<PageNodeData>[]>([])

  useEffect(() => {
    startTransition(() => {
      setNodes((prev) => {
        const posById = new Map(prev.map((n) => [n.id, n.position]))
        return built.nodes.map((n) => ({
          ...n,
          position: posById.get(n.id) ?? n.position,
        }))
      })
    })
  }, [built])

  const onNodesChange = useCallback((changes: NodeChange<Node<PageNodeData>>[]) => {
    setNodes((nds) => applyNodeChanges(changes, nds))
  }, [])

  const tidy = useCallback(() => {
    setNodes((nds) => layoutGrid(nds))
    requestAnimationFrame(() => {
      fitView({ padding: 0.2, duration: 220 })
    })
  }, [fitView])

  const didInitialFit = useRef(false)
  useEffect(() => {
    if (nodes.length === 0) {
      didInitialFit.current = false
      return
    }
    if (didInitialFit.current) return
    didInitialFit.current = true
    requestAnimationFrame(() => {
      fitView({ padding: 0.2, duration: 200 })
    })
  }, [nodes.length, fitView])

  const onNodeClick = useCallback(
    (_event: MouseEvent, node: Node<PageNodeData>) => {
      setActivePageId(node.id)
      setViewMode('editor')
    },
    [setActivePageId, setViewMode],
  )

  return (
    <div className="flex h-full min-h-[320px] flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-3 py-2">
        {selectedTagSignatures.size > 0 && (
          <button
            type="button"
            className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-3 py-1.5 text-xs font-medium text-[var(--text-h)] hover:bg-[var(--accent)]/15"
            onClick={clearTagSelection}
            title="Clear selected tags and hide same-tag links"
          >
            Clear tag links
          </button>
        )}
        <button
          type="button"
          className="ml-auto rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-3 py-1.5 text-xs font-medium text-[var(--text-h)] hover:bg-[var(--accent)]/15"
          onClick={tidy}
          title="Arrange nodes in a grid and zoom to fit"
        >
          Tidy
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={onNodeClick}
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
          proOptions={{ hideAttribution: true }}
          minZoom={0.2}
          maxZoom={1.5}
        >
          <Controls />
          <MiniMap
            nodeStrokeWidth={2}
            maskColor="color-mix(in srgb, var(--bg) 75%, transparent)"
          />
        </ReactFlow>
      </div>
      <p className="border-t border-[var(--border)] px-3 py-2 text-[10px] text-[var(--text-muted)]">
        Drag nodes to reposition. Tidy arranges in a grid. Click a node to edit. Click a tag to link
        pages that share it; Ctrl/Cmd-click toggles extra tags. Lines connect pages with the same tag.
      </p>
    </div>
  )
}

export function GraphView() {
  return (
    <ReactFlowProvider>
      <GraphTagSelectionProvider>
        <GraphCanvas />
      </GraphTagSelectionProvider>
    </ReactFlowProvider>
  )
}
