import { useEffect } from 'react'
import { GraphView } from './components/Graph/GraphView'
import { PageEditor } from './components/PageEditor/PageEditor'
import { Sidebar } from './components/Sidebar/Sidebar'
import { TagFilter } from './components/TagFilter/TagFilter'
import { useAppStore } from './store/useAppStore'

function App() {
  const viewMode = useAppStore((s) => s.viewMode)
  const setViewMode = useAppStore((s) => s.setViewMode)
  const pages = useAppStore((s) => s.pages)
  const activePageId = useAppStore((s) => s.activePageId)
  const addPage = useAppStore((s) => s.addPage)

  const activePage = pages.find((p) => p.id === activePageId)

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null
      const tag = el?.tagName
      const editing =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        el?.isContentEditable

      if (ev.metaKey || ev.ctrlKey || ev.altKey) return

      if (ev.key === 'e' && !editing) {
        ev.preventDefault()
        setViewMode('editor')
      }
      if (ev.key === 'g' && !editing) {
        ev.preventDefault()
        setViewMode('graph')
      }
      if (ev.key === 'n' && !editing) {
        ev.preventDefault()
        addPage()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setViewMode, addPage])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--bg)]">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--text-h)]">Taggy</h1>
          <p className="text-xs text-[var(--text-muted)]">Tagged JSON pages · filters · graph</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-[var(--text-muted)] sm:inline">Shortcuts: E editor · G graph · N new</span>
          <div className="inline-flex rounded-lg border border-[var(--border)] p-0.5">
            <button
              type="button"
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                viewMode === 'editor'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text)] hover:bg-[var(--accent)]/10'
              }`}
              onClick={() => setViewMode('editor')}
            >
              Editor
            </button>
            <button
              type="button"
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                viewMode === 'graph'
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text)] hover:bg-[var(--accent)]/10'
              }`}
              onClick={() => setViewMode('graph')}
            >
              Graph
            </button>
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="h-44 shrink-0 border-b border-[var(--border)] md:h-auto md:w-60 md:border-b-0 md:border-r">
          <Sidebar />
        </div>

        <main className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[var(--bg)]">
          {pages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
              <p className="max-w-sm text-[var(--text-muted)]">No pages yet. Create one to start building your document.</p>
              <button
                type="button"
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white"
                onClick={() => addPage()}
              >
                Create first page
              </button>
            </div>
          ) : viewMode === 'editor' ? (
            activePage ? (
              <div className="h-full overflow-y-auto">
                <PageEditor key={activePage.id} page={activePage} />
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                <p className="text-[var(--text-muted)]">Select a page from the sidebar.</p>
              </div>
            )
          ) : (
            <div className="h-full min-h-[400px]">
              <GraphView />
            </div>
          )}
        </main>

        <div className="h-56 shrink-0 border-t border-[var(--border)] md:h-auto md:w-72 md:border-l md:border-t-0">
          <TagFilter />
        </div>
      </div>
    </div>
  )
}

export default App
