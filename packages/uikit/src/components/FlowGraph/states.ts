/**
 * How a connector shows its state. Colour is never the only sign: each state
 * also has its own line pattern, width, motion or end mark, so the states stay
 * apart in greyscale and with motion turned off.
 */
import type { FlowState } from './types'

export interface WireStyle {
  label: string
  color: string
  width: number
  /** SVG dash pattern; none is a solid line. */
  dash?: string
  /** Strokes travel along the wire. With motion turned off the wire shows `dash` instead. */
  moves?: boolean
  /** A quiet solid line under the moving strokes or the dashes. */
  track?: boolean
  end: 'arrow' | 'cross' | 'pause'
}

/** The words and marks of a status, for every place that shows one. The colours
 *  are the `--status-*` tokens of styles.css. */
export const STATUS_STYLE = {
  waiting: { label: 'waiting', color: 'var(--status-waiting)' },
  working: { label: 'working', color: 'var(--status-working)' },
  blocked: { label: 'needs a person', color: 'var(--status-blocked)' },
  done: { label: 'done', color: 'var(--status-done)' },
  failed: { label: 'failed', color: 'var(--status-failed)' },
} as const

/** The cards carry the state. A wire is neutral at rest, also when its data has
 *  arrived, and has a colour only while something happens on it. */
const REST = 'var(--status-wire)'

export const WIRE_STYLE: Record<FlowState, WireStyle> = {
  idle: { label: 'idle', color: REST, width: 1, end: 'arrow' },
  queued: { label: 'waiting', color: REST, width: 1.4, dash: '3 5', end: 'arrow' },
  running: { label: 'flowing', color: STATUS_STYLE.working.color, width: 1.95, dash: '9 7', moves: true, track: true, end: 'arrow' },
  stalled: { label: STATUS_STYLE.blocked.label, color: STATUS_STYLE.blocked.color, width: 1.65, dash: '6 5', end: 'pause' },
  error: { label: STATUS_STYLE.failed.label, color: STATUS_STYLE.failed.color, width: 1.65, dash: '2.5 4', end: 'cross' },
  ok: { label: 'delivered', color: REST, width: 1.55, end: 'arrow' },
}

/** Reading order for legends. */
export const FLOW_STATES: FlowState[] = ['idle', 'queued', 'running', 'stalled', 'error', 'ok']

/** Time for a new wire or a new state to run from the source to the target, and for a removed wire to go. */
export const DRAW_MS = 460

export const FLOW_CSS = `
@keyframes flowWireDraw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes flowWireBack{from{stroke-dashoffset:0}to{stroke-dashoffset:1}}
@keyframes flowWireOn{from{stroke-dashoffset:0}to{stroke-dashoffset:-1}}
@keyframes flowMarkIn{from{opacity:0}}
.flow-wire-draw{stroke-dasharray:1;animation:flowWireDraw ${DRAW_MS}ms cubic-bezier(.4,0,.2,1) both}
.flow-wire-undraw{stroke-dasharray:1;animation:flowWireBack ${DRAW_MS}ms cubic-bezier(.4,0,.2,1) both}
.flow-wire-undraw-on{animation-name:flowWireOn}
.flow-mark{animation:flowMarkIn 160ms ease both}
/* The strokes on a new or changed wire wait until its line is there. */
.flow-packets-late{animation:flowMarkIn 200ms ease ${DRAW_MS}ms backwards}
/* The jacket of a new ribbon closes after its wires are there. */
.flow-sleeve-in{animation:flowMarkIn 240ms ease 320ms backwards}
.flow-sleeve{transition:stroke 140ms ease}
.flow-cable[role=button]{cursor:pointer;outline:none}
.flow-cable[role=button]:hover .flow-sleeve,.flow-cable[role=button]:focus-visible .flow-sleeve{stroke:var(--flow-sleeve-on)}
/* The place to take a clip keeps its size on the screen when the host sets --flow-px, the length of one screen px. */
.flow-clip{outline:none;touch-action:none}
.flow-clip-x{cursor:ew-resize}
.flow-clip-y{cursor:ns-resize}
.flow-clip-hit{stroke:transparent;stroke-width:calc(24px * var(--flow-px,1));stroke-linecap:square;pointer-events:stroke}
.flow-clip-body{transition:transform 260ms cubic-bezier(.3,1.9,.5,1),fill 120ms ease}
.flow-clip:hover .flow-clip-body,.flow-clip:focus-visible .flow-clip-body{transform:scale(1.25);fill:var(--color-uikit-ink)}
.flow-clip[data-moving] .flow-clip-body{transform:scale(1.4);fill:var(--color-uikit-ink)}
.flow-clip:focus-visible .flow-clip-body{stroke:var(--color-uikit-accent);stroke-width:1.5px}
@media (pointer:coarse){.flow-clip-hit{stroke-width:calc(36px * var(--flow-px,1))}}
@media (prefers-reduced-motion:reduce){
.flow-clip-body{transition:none}
.flow-mark,.flow-sleeve-in{animation:none}
.flow-wire-draw{animation-duration:1ms}
}
`
