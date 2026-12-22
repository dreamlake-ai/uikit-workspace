import { useState, type ReactNode } from 'react'
import { Button, Dialog } from '@dreamlake/uikit'
import { Box, Maximize2, Package, Play, Square, X } from 'lucide-react'

// Every name and value here is made up. Nothing is fetched.
type Item = {
  kind: 'Scene' | 'Bundle'
  title: string
  description: string
  meta: string
  /** Has a live viewer to Try. */
  runnable?: boolean
}

const ITEMS: Item[] = [
  {
    kind: 'Scene',
    title: 'Paper lantern arm',
    meta: 'v3',
    runnable: true,
    description: 'A two-joint arm beside a paper lantern. Sample text for the layout.',
  },
  {
    kind: 'Bundle',
    title: 'Kitchen shapes',
    meta: '18 entries',
    description: 'Cups, bowls and blocks. Sample text for the layout.',
  },
]

/** A drawing that stands in for a thumbnail. */
function Drawing({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={`text-uikit-muted ${className}`}
    >
      <path d="M20 82h120" stroke="currentColor" strokeWidth="1.5" />
      <path d="M46 82V52l30-22 26 16" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="46" cy="52" r="4" fill="currentColor" />
      <circle cx="76" cy="30" r="4" fill="currentColor" />
      <rect x="104" y="62" width="20" height="20" rx="3" fill="currentColor" opacity="0.4" />
    </svg>
  )
}

type Entries = 'ready' | 'loading' | 'error' | 'empty'

/** A bundle's contents: its own scroll area, with room around the entries. */
function Gallery({ state, onRetry }: { state: Entries; onRetry: () => void }) {
  let body: ReactNode
  if (state === 'loading') body = <div role="status">Loading entries…</div>
  else if (state === 'error')
    body = (
      <div role="alert">
        Could not load the entries.{' '}
        <Button variant="ghost" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    )
  else if (state === 'empty') body = <div>This version has no entries.</div>
  else
    body = (
      <>
        <ul
          aria-label="Entries"
          className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 p-0"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <li key={i} className="m-0 min-w-0 rounded-lg bg-uikit-bg p-2">
              <Drawing className="block aspect-[4/3] w-full" />
              <div className="truncate text-uikit-12 text-uikit-ink">Sample shape {i + 1}</div>
              <div className="text-uikit-12">Model</div>
            </li>
          ))}
        </ul>
        <div className="text-uikit-12">Showing 12 of 18 entries.</div>
      </>
    )
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Bundle contents"
      className="absolute inset-0 flex flex-col gap-4 overflow-y-auto p-4 text-uikit-13 text-uikit-muted md:p-6"
    >
      {body}
    </div>
  )
}

function Shell({
  item,
  entries,
  onRetry,
  onOpenPage,
  onClose,
}: {
  item: Item
  entries: Entries
  onRetry: () => void
  onOpenPage: () => void
  onClose: () => void
}) {
  const [running, setRunning] = useState(false)
  const bundle = item.kind === 'Bundle'
  return (
    <div className="relative flex h-full min-h-0 min-w-0 flex-col pt-11 md:flex-row md:pt-0">
      {/* First in the DOM, so focus starts here; drawn at the outer corner.
          When narrow it has its own strip, clear of the viewer’s controls. */}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute right-2 top-1.5 z-10 md:right-3 md:top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-uikit-bg text-uikit-muted hover:text-uikit-ink"
      >
        <X size={16} aria-hidden="true" />
      </button>

      {/* The stage: edge to edge, no inset and no header above it. */}
      <div
        className={`relative min-w-0 shrink-0 overflow-hidden bg-uikit-faint md:h-auto md:flex-1 ${bundle ? 'h-[55%]' : 'h-[46%]'}`}
      >
        {bundle ? (
          <Gallery state={entries} onRetry={onRetry} />
        ) : running ? (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-uikit-13 text-uikit-muted">
            The app mounts the live 3D viewer here. This site does not load it.
          </div>
        ) : (
          <>
            <Drawing className="absolute inset-0 h-full w-full" />
            <span className="absolute bottom-3 left-3 rounded-md bg-uikit-bg px-2 py-1 text-uikit-12 text-uikit-muted">
              Still image. Press Try for the live view.
            </span>
          </>
        )}
      </div>

      {/* The details pane: the only place for the title and actions. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto border-0 border-t border-solid border-uikit-faint p-5 md:w-[340px] md:flex-none md:border-l md:border-t-0 md:p-6">
        <div className="flex flex-col gap-1.5 md:pr-9">
          <div className="text-uikit-12 text-uikit-muted">@sample-workspace</div>
          <div className="break-words text-[20px] font-semibold leading-tight text-uikit-ink">
            {item.title}
          </div>
          <div className="text-uikit-12 text-uikit-muted">
            {item.kind} · {item.meta}
          </div>
        </div>
        <div className="text-uikit-13 leading-relaxed text-uikit-ink">{item.description}</div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Maximize2 size={12} aria-hidden="true" />}
            onClick={onOpenPage}
          >
            Open
          </Button>
          {item.runnable && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={
                running ? (
                  <Square size={12} aria-hidden="true" />
                ) : (
                  <Play size={12} aria-hidden="true" />
                )
              }
              onClick={() => setRunning((value) => !value)}
            >
              {running ? 'Stop' : 'Try'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export function QuickViewSpec() {
  const [item, setItem] = useState<Item | null>(null)
  const [entries, setEntries] = useState<Entries>('ready')
  const close = () => setItem(null)
  // The app navigates to the item's page. Here, jump to the docked example.
  const openPage = () => {
    close()
    // After the dialog has returned focus to the card.
    setTimeout(() => {
      document.getElementById('full-page-with-docked-panels')?.scrollIntoView()
    }, 50)
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
        {ITEMS.map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={() => setItem(card)}
            className="flex cursor-pointer flex-col gap-2 rounded-lg border-0 bg-uikit-faint p-3 text-left text-uikit-ink"
          >
            {card.kind === 'Scene' ? (
              <Box size={18} aria-hidden="true" />
            ) : (
              <Package size={18} aria-hidden="true" />
            )}
            <span className="text-uikit-13 font-medium">{card.title}</span>
            <span className="text-uikit-12 text-uikit-muted">{card.kind}</span>
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-uikit-12">
        Bundle entries
        <select value={entries} onChange={(e) => setEntries(e.target.value as Entries)}>
          <option value="ready">Loaded</option>
          <option value="loading">Loading</option>
          <option value="error">Failed</option>
          <option value="empty">Empty</option>
        </select>
      </label>
      {item && (
        <Dialog
          open
          managedFocus
          onClose={close}
          aria-label={item.title}
          showEscHint={false}
          width={1200}
          // The shell draws its own edges: no panel padding, and the dialog
          // body fills it without scrolling so each side can.
          className="h-[calc(100dvh-16px)] max-h-[860px] max-w-[calc(100vw-16px)] gap-0 rounded-2xl p-0 md:h-[88dvh] md:max-w-[calc(100vw-48px)] [&>[data-slot=dialog-body]]:m-0 [&>[data-slot=dialog-body]]:flex-1 [&>[data-slot=dialog-body]]:overflow-hidden [&>[data-slot=dialog-body]]:p-0"
        >
          <Shell
            item={item}
            entries={entries}
            onRetry={() => setEntries('ready')}
            onOpenPage={openPage}
            onClose={close}
          />
        </Dialog>
      )}
    </div>
  )
}
