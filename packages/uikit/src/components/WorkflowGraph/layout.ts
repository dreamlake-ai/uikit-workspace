/**
 * Workflow layout — turns a WorkflowSpec into a graph for the flow engine.
 *
 * STAGES ARE HUBS. A stage stands before its members, and all members of a
 * stage stand before the next stage. The graph's edges:
 *  - `id`      — a data edge inside one stage, member → member;
 *  - `id#up`   — a data edge to another stage, source member → that stage;
 *  - `id#dn`   — the same edge, stage → target member;
 *  - `fan-…`   — stage → a member that no edge feeds;
 *  - `spine-…` — stage → next stage, where no member connects them.
 *
 * Agent instances stand under their uda card (horizontal) or to its right
 * (vertical), in space that the engine keeps free of wires.
 */
import { shiftLayout } from '../FlowGraph/geometry'
import { layoutFlow } from '../FlowGraph/layout'
import type { CableMode, FlowEdge, FlowLayout, FlowNode } from '../FlowGraph/types'
import { nodeInputs, nodeOutputs, type AgentInstance, type WorkflowNodeSpec, type WorkflowSpec } from './spec'
import { WF_AGENT_H, WF_AGENT_W, WF_NODE_H, WF_NODE_W } from './nodes/chrome'

export type WfOrientation = 'vertical' | 'horizontal'

export interface WfRect { x: number; y: number; w: number; h: number }
export interface WfPt { x: number; y: number }

/**
 * User layout overrides for ONE orientation, persisted by the host and merged
 * onto the freshly-computed default layout. A sparse map: any id/segKey absent
 * here falls back to its default position, so added nodes appear at their
 * computed spot and removed ones simply drop out of the record.
 *  - `nodes`  — stage / member node id → absolute position (drag).
 *  - `bends`  — edge segKey → bend fraction along the edge (tag drag along).
 *  - `lifts`  — edge segKey → perpendicular offset onto a leader (tag drag across).
 */
export interface WfLayoutOverrides {
  nodes?: Record<string, { x: number; y: number }>
  bends?: Record<string, number>
  lifts?: Record<string, number>
}

export interface WfAgentRect extends WfRect { nodeId: string; agentId: string }

export interface WorkflowLayoutResult {
  stageRects: Record<string, WfRect>
  nodeRects: Record<string, WfRect>
  agentRects: WfAgentRect[]
  size: { w: number; h: number }
  /** The routed graph. Its card ids are `stageKey(id)` and `memberKey(id)`. */
  flow: FlowLayout
  /** What each connector of `flow` stands for. */
  links: WfLink[]
}

export interface WfLink {
  key: string
  /** The spec edge, unless the connector is a dispatch or a spine. */
  edgeId?: string
  /** Stage and member ids whose selection raises this connector. */
  ids: string[]
  spine?: boolean
  /** The member it delivers to, for a dispatch. */
  fan?: string
}

export interface WorkflowLayoutOptions {
  cable?: CableMode
  /** Cable name per spec edge id. */
  cableByEdgeId?: Record<string, string>
  expanded?: Iterable<string>
  /** `flow` of the layout on screen. Cards then keep their order and move little. */
  previous?: FlowLayout | null
}

export const stageKey = (id: string) => `s:${id}`
export const memberKey = (id: string) => `n:${id}`

/** Named output ports are written beside the card; wires turn after the names. */
function portNameWidth(n: WorkflowNodeSpec): number {
  const outs = nodeOutputs(n)
  return outs.length > 1 ? Math.max(...outs.map((p) => p.name.length)) * 5 + 14 : 0
}

const MARGIN = 40
const AGENT_GAP = 6
const AGENT_INDENT = 10
const AGENT_SIDE_GAP = 24   // uda card → its agent column (vertical layout)
/** A wide stage breaks into several lines. The wires to the later lines run in one ribbon. */
const MAX_PER_LINE = { vertical: 6, horizontal: 10 }

export function layoutWorkflow(
  spec: WorkflowSpec,
  orientation: WfOrientation,
  agentsByNodeId?: Record<string, AgentInstance[]>,
  { cable, cableByEdgeId, expanded, previous }: WorkflowLayoutOptions = {},
): WorkflowLayoutResult {
  const vertical = orientation === 'vertical'
  const stageIndex = new Map(spec.stages.map((s, i) => [s.id, i]))
  const members = new Map(spec.nodes.filter((n) => stageIndex.has(n.stageId)).map((n) => [n.id, n]))
  const card = { w: WF_NODE_W, h: WF_NODE_H }
  const face = { x: 0, y: 0, ...card }

  const nodes: FlowNode[] = []
  for (const s of spec.stages) nodes.push({ id: stageKey(s.id), ...card, band: 2 * stageIndex.get(s.id)! })
  for (const n of members.values()) {
    const agents = agentsByNodeId?.[n.id]?.length ?? 0
    const stack = agents * (WF_AGENT_H + AGENT_GAP) - AGENT_GAP
    const ports = (dir: 'in' | 'out', list: { name: string }[]) => list.map((p, i) => {
      const a = portAnchor(face, dir, i, list.length, orientation)
      return { id: p.name, at: vertical ? a.x : a.y }
    })
    nodes.push({
      id: memberKey(n.id), ...card, band: 2 * stageIndex.get(n.stageId)! + 1,
      ports: { in: ports('in', nodeInputs(n)), out: ports('out', nodeOutputs(n)) },
      reserve: vertical
        ? agents > 0 ? { right: AGENT_SIDE_GAP + WF_AGENT_W, bottom: Math.max(0, stack - WF_NODE_H) } : undefined
        : { right: portNameWidth(n), bottom: agents > 0 ? stack + 16 : 0 },
    })
  }

  const edges: FlowEdge[] = []
  const links: WfLink[] = []
  const add = (link: WfLink, edge: Omit<FlowEdge, 'id'>) => { links.push(link); edges.push({ id: link.key, ...edge }) }
  const clipped = new Set(spec.presentation?.clips?.flatMap((c) => c.edgeIds))
  const fed = new Set<string>()
  const entered = new Set<string>()
  for (const e of spec.edges) {
    const a = members.get(e.from)
    const b = members.get(e.to)
    fed.add(e.to)
    if (!a || !b) continue
    const name = cableByEdgeId?.[e.id]
    const from = { from: memberKey(e.from), fromPort: e.fromPort ?? 'out', cable: name }
    const to = { to: memberKey(e.to), toPort: e.toPort ?? 'in', cable: name }
    // A wire in a manual clip runs through the clip instead of the stage.
    if (a.stageId === b.stageId || clipped.has(e.id)) {
      add({ key: e.id, edgeId: e.id, ids: [e.from, e.to] }, { ...from, ...to })
      continue
    }
    entered.add(b.stageId)
    const ids = [e.from, e.to, b.stageId]
    add({ key: `${e.id}#up`, edgeId: e.id, ids }, { ...from, to: stageKey(b.stageId) })
    add({ key: `${e.id}#dn`, edgeId: e.id, ids }, { from: stageKey(b.stageId), ...to })
  }
  for (const n of members.values()) {
    if (fed.has(n.id)) continue
    add({ key: `fan-${n.stageId}-${n.id}`, ids: [n.stageId, n.id], fan: n.id }, { from: stageKey(n.stageId), to: memberKey(n.id) })
  }
  const filled = new Set([...members.values()].map((n) => n.stageId))
  spec.stages.forEach((a, i) => {
    const b = spec.stages[i + 1]
    if (!b || (filled.has(a.id) && entered.has(b.id))) return
    add({ key: `spine-${a.id}`, ids: [a.id, b.id], spine: true }, { from: stageKey(a.id), to: stageKey(b.id) })
  })

  let flow = layoutFlow({
    nodes, edges, orientation, cable, expanded, previous, maxPerLayer: MAX_PER_LINE[orientation],
  })
  if (!previous) flow = shiftLayout(flow, MARGIN - flow.bounds.x, MARGIN - flow.bounds.y)

  const stageRects: Record<string, WfRect> = {}
  const nodeRects: Record<string, WfRect> = {}
  const agentRects: WfAgentRect[] = []
  for (const s of spec.stages) stageRects[s.id] = flow.nodes[stageKey(s.id)]
  for (const n of members.values()) {
    const r = (nodeRects[n.id] = flow.nodes[memberKey(n.id)])
    agentsByNodeId?.[n.id]?.forEach((a, i) => {
      const step = i * (WF_AGENT_H + AGENT_GAP)
      agentRects.push({
        nodeId: n.id, agentId: a.agentId, w: WF_AGENT_W, h: WF_AGENT_H,
        x: vertical ? r.x + WF_NODE_W + AGENT_SIDE_GAP : r.x + AGENT_INDENT,
        y: vertical ? r.y + step : r.y + WF_NODE_H + 8 + step,
      })
    })
  }
  const { x, y, w, h } = flow.bounds
  return { stageRects, nodeRects, agentRects, size: { w: x + w + MARGIN, h: y + h + MARGIN }, flow, links }
}

/**
 * Port anchor on a rect for edges. Ports sit on the flow-axis faces:
 * vertical → in on top / out on bottom; horizontal → in on left / out on
 * right. Multiple ports spread along the face, clustered at the center.
 */
export function portAnchor(
  rect: WfRect,
  dir: 'in' | 'out',
  index: number,
  count: number,
  orientation: WfOrientation,
): WfPt {
  // Wide spread so parallel edges (and port-name labels) stay separated —
  // e.g. a switch's high/mid/low/default ports, or a hub receiving many
  // convergence segments.
  const GAP = 38
  const span = orientation === 'vertical' ? rect.w : rect.h
  const gap = count <= 1 ? 0 : Math.min(GAP, (span - 16) / (count - 1))
  const start = span / 2 - (gap * (count - 1)) / 2
  const along = start + index * gap
  if (orientation === 'vertical') {
    return { x: rect.x + along, y: dir === 'in' ? rect.y : rect.y + rect.h }
  }
  return { x: dir === 'in' ? rect.x : rect.x + rect.w, y: rect.y + along }
}

/** Orthogonal polyline with rounded corners → SVG path. */
export function roundedPath(pts: WfPt[], r = 10): string {
  if (pts.length < 2) return ''
  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i - 1]
    const c = pts[i]
    const n = pts[i + 1]
    const inLen = Math.hypot(c.x - p.x, c.y - p.y)
    const outLen = Math.hypot(n.x - c.x, n.y - c.y)
    const rr = Math.min(r, inLen / 2, outLen / 2)
    const inX = c.x - Math.sign(c.x - p.x) * rr
    const inY = c.y - Math.sign(c.y - p.y) * rr
    const outX = c.x + Math.sign(n.x - c.x) * rr
    const outY = c.y + Math.sign(n.y - c.y) * rr
    d += ` L ${inX} ${inY} Q ${c.x} ${c.y} ${outX} ${outY}`
  }
  const last = pts[pts.length - 1]
  d += ` L ${last.x} ${last.y}`
  return d
}
