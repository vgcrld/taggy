import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Tag } from '../../types'
import { tagSignature } from '../../utils/tagUtils'

type GraphTagSelectionValue = {
  selectedTagSignatures: ReadonlySet<string>
  onTagChipInteraction: (event: React.MouseEvent, tag: Tag) => void
  clearTagSelection: () => void
}

const GraphTagSelectionContext = createContext<GraphTagSelectionValue | null>(null)

export function GraphTagSelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set())

  const onTagChipInteraction = useCallback((event: React.MouseEvent, tag: Tag) => {
    const sig = tagSignature(tag)
    if (!sig) return
    const toggle = event.ctrlKey || event.metaKey
    setSelected((prev) => {
      if (toggle) {
        const next = new Set(prev)
        if (next.has(sig)) next.delete(sig)
        else next.add(sig)
        return next
      }
      return new Set([sig])
    })
  }, [])

  const clearTagSelection = useCallback(() => {
    setSelected(new Set())
  }, [])

  const value = useMemo(
    (): GraphTagSelectionValue => ({
      selectedTagSignatures: selected,
      onTagChipInteraction,
      clearTagSelection,
    }),
    [selected, onTagChipInteraction, clearTagSelection],
  )

  return (
    <GraphTagSelectionContext.Provider value={value}>{children}</GraphTagSelectionContext.Provider>
  )
}

/** Hook is co-located with provider for this feature module. */
// eslint-disable-next-line react-refresh/only-export-components -- hook + provider pair
export function useGraphTagSelection(): GraphTagSelectionValue {
  const ctx = useContext(GraphTagSelectionContext)
  if (!ctx) {
    throw new Error('useGraphTagSelection must be used within GraphTagSelectionProvider')
  }
  return ctx
}
