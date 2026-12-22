import { useState } from 'react'
import { ResizableLayout } from '@dreamlake/uikit'

const SCENES = ['Paper lantern arm', 'Blue block stacking', 'Teapot on a turntable']

export function ListDetailSpec() {
  const [selected, setSelected] = useState(SCENES[0])
  const [panel, setPanel] = useState<'left' | 'middle' | 'right'>('left')
  return (
    <div className="relative h-[260px] w-full">
      <ResizableLayout
        compactBreakpoint={768}
        compactLabels={{ left: 'List', middle: 'Details' }}
        compactPanel={panel}
        onCompactPanelChange={setPanel}
        right={null}
        rightHidden
        leftFixedPx={220}
        padding={0}
        gap={12}
        left={
          <ul
            aria-label="Sample scenes"
            className="m-0 h-full list-none overflow-y-auto rounded-lg bg-uikit-panel p-2"
          >
            {SCENES.map((name) => (
              <li key={name} className="m-0 p-0">
                <button
                  type="button"
                  aria-pressed={name === selected}
                  onClick={() => {
                    setSelected(name)
                    // On a narrow screen, picking a row shows its details.
                    setPanel('middle')
                  }}
                  className="w-full cursor-pointer truncate rounded-md border-0 bg-transparent px-2 py-1.5 text-left text-uikit-13 text-uikit-ink aria-pressed:bg-uikit-ink-5"
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
        }
        middle={
          <div className="h-full overflow-y-auto rounded-lg bg-uikit-panel p-4 text-uikit-13">
            <strong>{selected}</strong>
            <div className="mt-2 text-uikit-muted">
              Made-up sample. The list keeps its place while the details change.
            </div>
          </div>
        }
      />
    </div>
  )
}
