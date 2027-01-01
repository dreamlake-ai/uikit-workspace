/**
 * Data shapes of the flow layout engine: a general directed graph in, card
 * places plus one routed path per edge out. No imports, so a worker, a test or
 * another canvas can use the engine without React.
 */

export type FlowOrientation = 'horizontal' | 'vertical'

/**
 * Which edges run together as a ribbon.
 *  - `auto`  — edges with the same `cable` name, then edges that leave or enter
 *              one card together, then edges that share a corridor.
 *  - `named` — only edges with the same `cable` name.
 *  - `off`   — every edge keeps its own full spacing.
 */
export type CableMode = 'auto' | 'named' | 'off'

/** The same six words as PipelineGraph's `EdgeFlow`. */
export type FlowState = 'running' | 'queued' | 'stalled' | 'error' | 'ok' | 'idle'

export interface FlowPoint { x: number; y: number }
export interface FlowRect extends FlowPoint { w: number; h: number }

/** A named port at a fixed place: `at` is the distance in px along the card's face. */
export interface FlowPort { id: string; at: number }

export interface FlowReserve { right?: number; bottom?: number }

export interface FlowNode {
  id: string
  w: number
  h: number
  /** Space beside the card for what belongs to it, e.g. a caption or a progress bar
   *  under it. Other cards and wires stay out of it. `w` and `h` do not contain it:
   *  cards line up, and wires arrive, at the card alone. In a vertical layout with
   *  `bottom` alone, the card's wires leave from its side and run past that space. */
  reserve?: FlowReserve
  /** Fixed ports. Without them the engine orders the wires on each face itself. */
  ports?: { in?: FlowPort[]; out?: FlowPort[] }
  /** All cards of a lower band stand before all cards of a higher band. */
  band?: number
}

export interface FlowEdge {
  id: string
  from: string
  to: string
  fromPort?: string
  toPort?: string
  /** Edges with the same name run in one ribbon. */
  cable?: string
  state?: FlowState
}

export interface FlowRoute {
  id: string
  from: string
  to: string
  /** Orthogonal polyline from the source's face to the target's face. The
   *  segments alternate: along the flow, across it, along the flow, … */
  points: FlowPoint[]
  /** Corner radius for each inner point (`points.length - 2` values). */
  radii: number[]
  cable?: string
  /** Stretches where the wire runs in its ribbon, as segment index + fraction. */
  shared?: [number, number][]
  /** Where a clip pulls the wire out of its straight line. */
  bends?: import('./pinch').WireBend[]
  /** The edge closes a cycle and runs against the flow. */
  back: boolean
  state?: FlowState
}

export interface FlowCable {
  id: string
  name?: string
  /** Why these edges travel together. */
  kind: 'named' | 'source' | 'target' | 'path'
  /** Members in wire order: across the ribbon from its low to its high side. */
  edges: string[]
  gap: number
  expanded: boolean
  /** The middle of the ribbon's longest shared stretch. */
  anchor: FlowPoint
}

export interface FlowLayout {
  orientation: FlowOrientation
  nodes: Record<string, FlowRect>
  /** Space beside a card that wires stay out of, for the cards that have any. */
  reserve?: Record<string, FlowReserve>
  routes: Record<string, FlowRoute>
  cables: FlowCable[]
  /** Connectors that are not drawn while cards move, because they would cross others on the way. */
  waiting?: ReadonlySet<string>
  /** Contains every card, reserved space and connector. */
  bounds: FlowRect
}

export interface FlowLayoutInput {
  nodes: FlowNode[]
  edges: FlowEdge[]
  orientation?: FlowOrientation
  /** Default `auto`. */
  cable?: CableMode
  /** Ids of cables drawn with wide spacing. */
  expanded?: Iterable<string>
  /** The layout on screen. What is there keeps its order and moves little. */
  previous?: FlowLayout | null
  /** Most cards side by side in one layer. Default: no limit. */
  maxPerLayer?: number
  /** Distance between cards in one layer. Default 40. */
  nodeGap?: number
  /** Smallest distance between two layers. Default 72. */
  layerGap?: number
  /** Distance between wires of one ribbon. Default 5. */
  wireGap?: number
}
