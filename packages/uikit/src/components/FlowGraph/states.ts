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
  /** CSS class of the motion. */
  motion?: string
  /** A quiet solid line under the moving dashes. */
  track?: boolean
  end: 'arrow' | 'cross'
}

export const WIRE_STYLE: Record<FlowState, WireStyle> = {
  idle: { label: 'idle', color: 'var(--color-uikit-edge-idle)', width: 1.2, end: 'arrow' },
  queued: { label: 'queued', color: 'var(--color-uikit-tone-warm-gray)', width: 1.9, dash: '0.1 5.4', motion: 'flow-wire-queued', end: 'arrow' },
  running: { label: 'running', color: 'var(--color-uikit-tone-blue)', width: 2.1, dash: '9 7', motion: 'flow-wire-running', track: true, end: 'arrow' },
  stalled: { label: 'stalled', color: 'var(--color-uikit-tone-amber)', width: 1.7, dash: '6 5', motion: 'flow-wire-stalled', end: 'arrow' },
  error: { label: 'error', color: 'var(--color-uikit-tone-red)', width: 1.8, dash: '2.5 4', end: 'cross' },
  ok: { label: 'ok', color: 'var(--color-uikit-tone-green)', width: 1.7, end: 'arrow' },
}

/** Reading order for legends. */
export const FLOW_STATES: FlowState[] = ['idle', 'queued', 'running', 'stalled', 'error', 'ok']

/** Time for a new wire or a new state to run from the source to the target, and for a removed wire to go. */
export const DRAW_MS = 460

export const FLOW_CSS = `
@keyframes flowWireRunning{to{stroke-dashoffset:-16}}
@keyframes flowWireQueued{to{stroke-dashoffset:-5.5}}
@keyframes flowWireStalled{0%,60%,100%{opacity:1}80%{opacity:.35}}
@keyframes flowWireDraw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes flowWireBack{from{stroke-dashoffset:0}to{stroke-dashoffset:1}}
@keyframes flowWireOn{from{stroke-dashoffset:0}to{stroke-dashoffset:-1}}
@keyframes flowMarkIn{from{opacity:0}}
.flow-wire-running{animation:flowWireRunning .8s linear infinite}
.flow-wire-queued{animation:flowWireQueued 1.6s linear infinite}
.flow-wire-stalled{animation:flowWireStalled 2.4s ease-in-out infinite}
.flow-wire-draw{stroke-dasharray:1;animation:flowWireDraw ${DRAW_MS}ms cubic-bezier(.4,0,.2,1) both}
.flow-wire-undraw{stroke-dasharray:1;animation:flowWireBack ${DRAW_MS}ms cubic-bezier(.4,0,.2,1) both}
.flow-wire-undraw-on{animation-name:flowWireOn}
.flow-mark{animation:flowMarkIn 160ms ease both}
/* The jacket of a new ribbon closes after its wires are there. */
.flow-sleeve-in{animation:flowMarkIn 240ms ease 320ms backwards}
.flow-sleeve{transition:stroke 140ms ease}
.flow-cable[role=button]{cursor:pointer;outline:none}
.flow-cable[role=button]:hover .flow-sleeve,.flow-cable[role=button]:focus-visible .flow-sleeve{stroke:var(--flow-sleeve-on)}
@media (prefers-reduced-motion:reduce){
.flow-wire-running,.flow-wire-queued,.flow-wire-stalled,.flow-mark,.flow-sleeve-in{animation:none}
.flow-wire-draw{animation-duration:1ms}
}
`
