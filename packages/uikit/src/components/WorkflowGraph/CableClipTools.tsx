import { useRef, useState } from 'react'
import type { WorkflowCableClip, WorkflowSpecEdge } from './spec'
import type { WfOrientation } from './layout'
import { clipPosition } from './cableClips'

export function CableClipHandle({
  clip,
  orientation,
  zoom,
  onMove,
  onOpen,
}: {
  clip: WorkflowCableClip
  orientation: WfOrientation
  zoom: number
  onMove?: (x: number, y: number) => void
  onOpen: () => void
}) {
  const drag = useRef<{
    clientX: number
    clientY: number
    x: number
    y: number
    moved: boolean
  } | null>(null)
  const pos = clipPosition(clip, orientation)
  return (
    <button
      type="button"
      data-node=""
      data-clip-id={clip.id}
      aria-label={`Cable clip ${clip.id}`}
      className="absolute rounded border border-uikit-ink bg-uikit-panel text-uikit-ink"
      style={{
        zIndex: 3,
        left: pos.x,
        top: pos.y,
        transform: 'translate(-50%, -50%)',
        padding: '1px 5px',
        fontSize: 11,
        cursor: onMove ? 'move' : 'pointer',
      }}
      onClick={(e) => {
        if (!e.detail || !drag.current?.moved) onOpen()
      }}
      onPointerDown={(e) => {
        e.stopPropagation()
        drag.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          x: clip.x,
          y: clip.y,
          moved: false,
        }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const start = drag.current
        if (!start || !onMove || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        const dx = (e.clientX - start.clientX) / zoom,
          dy = (e.clientY - start.clientY) / zoom
        if (Math.abs(dx) + Math.abs(dy) < 3 && !start.moved) return
        start.moved = true
        const delta = clipPosition({ x: dx, y: dy }, orientation)
        onMove(Math.round(start.x + delta.x), Math.round(start.y + delta.y))
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          e.currentTarget.releasePointerCapture(e.pointerId)
      }}
      onKeyDown={(e) => {
        if (!onMove || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        const delta = clipPosition(
          {
            x: e.key === 'ArrowLeft' ? -5 : e.key === 'ArrowRight' ? 5 : 0,
            y: e.key === 'ArrowUp' ? -5 : e.key === 'ArrowDown' ? 5 : 0,
          },
          orientation
        )
        onMove(clip.x + delta.x, clip.y + delta.y)
      }}
    >
      {clip.edgeIds.length}
    </button>
  )
}

export function CableClipTools({
  edges,
  clips,
  active,
  setActive,
  selected,
  wireState,
  setSelected,
  onChange,
  newPosition,
}: {
  edges: WorkflowSpecEdge[]
  clips: WorkflowCableClip[]
  active: string | null
  setActive: (id: string | null) => void
  selected: string | null
  wireState?: string
  setSelected: (id: string | null) => void
  onChange?: (clips: WorkflowCableClip[]) => void
  newPosition: () => { x: number; y: number }
}) {
  const current = clips.find((c) => c.id === active)
  const [checked, setChecked] = useState<string[]>(() => current?.edgeIds ?? [])
  const edge = edges.find((e) => e.id === selected)
  function apply() {
    if (!onChange || checked.length < 2) return
    if (current) onChange(clips.map((c) => (c.id === current.id ? { ...c, edgeIds: checked } : c)))
    else {
      const id = 'clip-' + crypto.randomUUID().slice(0, 8)
      onChange([...clips, { id, edgeIds: checked, ...newPosition() }])
      setActive(id)
    }
  }
  return (
    <section
      aria-label="Cable clips"
      data-node=""
      className="absolute bottom-3 right-3 z-10 max-w-xs rounded border border-uikit-faint bg-uikit-panel p-2 text-sm text-uikit-ink"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {active === null ? (
        <button type="button" onClick={() => setActive('')}>
          Cable clips
        </button>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <strong>Cable clips</strong>
            <button type="button" aria-label="Close cable clips" onClick={() => setActive(null)}>
              ×
            </button>
          </div>
          <select
            aria-label="Selected cable clip"
            value={current?.id ?? ''}
            onChange={(e) => setActive(e.target.value)}
          >
            <option value="">{onChange ? 'New clip' : 'Select clip'}</option>
            {clips.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>
          <ul className="my-2 max-h-40 overflow-auto">
            {edges
              .filter((e) => onChange || current?.edgeIds.includes(e.id))
              .map((e) => (
                <li key={e.id} className="flex items-center gap-2">
                  {onChange && (
                    <input
                      type="checkbox"
                      aria-label={`Include ${e.id}`}
                      checked={checked.includes(e.id)}
                      onChange={(ev) =>
                        setChecked(
                          ev.target.checked
                            ? [...checked, e.id]
                            : checked.filter((id) => id !== e.id)
                        )
                      }
                    />
                  )}
                  <button
                    type="button"
                    aria-pressed={selected === e.id}
                    onClick={() => setSelected(e.id)}
                  >
                    {e.id}
                  </button>
                </li>
              ))}
          </ul>
          {edge && (
            <p>
              {edge.from}.{edge.fromPort ?? 'out'} → {edge.to}.{edge.toPort ?? 'in'}
              {wireState && ' · ' + wireState}
            </p>
          )}
          <div className="flex gap-2">
            {onChange && (
              <button type="button" disabled={checked.length < 2} onClick={apply}>
                {current ? 'Update wires' : 'Add clip'}
              </button>
            )}
            {onChange && current && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onChange(
                      clips.map((c) => (c === current ? { ...c, expanded: !c.expanded } : c))
                    )
                  }
                >
                  {current.expanded ? 'Collapse' : 'Expand'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(clips.filter((c) => c !== current))
                    setActive('')
                  }}
                >
                  Remove clip
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}
