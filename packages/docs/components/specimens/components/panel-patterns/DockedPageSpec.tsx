import { PanelLayout, panelGroup, panelLeaf, panelSplit } from '@dreamlake/uikit'
import { PanelStage } from '../panel-layout/PanelStage'

// Built on mount, not at module scope: the builders mint ids from a counter.
const initial = () =>
  panelSplit(
    'row',
    [
      panelLeaf({ view: 'page', title: 'Paper lantern arm' }),
      panelGroup([
        panelLeaf({ view: 'memo', title: 'Memo' }),
        panelLeaf({ view: 'chat', title: 'Chat' }),
      ]),
    ],
    [62, 38],
  )

export function DockedPageSpec() {
  return (
    <PanelStage height={360}>
      <PanelLayout
        initial={initial}
        tabbed
        compactBreakpoint={768}
        className="p-2"
        primaryView="page"
        closable={(leaf) => leaf.view !== 'page'}
        renderBody={(leaf) =>
          leaf.view === 'page' ? (
            <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center p-4 text-center text-uikit-13 text-uikit-muted">
              The item’s full page. In the app a Scene’s 3D viewer is here; this site does not
              load it.
            </div>
          ) : (
            <textarea
              aria-label={`${leaf.title} draft`}
              defaultValue={`Sample ${leaf.title} panel. Type here, switch tabs, and come back.`}
              className="min-h-0 min-w-0 flex-1 resize-none border-0 bg-transparent p-3 text-uikit-13 text-uikit-ink"
            />
          )
        }
      />
    </PanelStage>
  )
}
