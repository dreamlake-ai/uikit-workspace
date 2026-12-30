/** Data-type pills: one per bundle of like wires, at a clear place on the wire. */
import type { FlowLayout, FlowPoint, FlowRoute } from '../FlowGraph/types'
import { nodeOutputs, type WorkflowNodeSpec, type WorkflowSpec } from './spec'
import type { WfLink, WfRect } from './layout'

export interface Pill {
  /** The connector that carries the pill; also its key in the layout overrides. */
  key: string
  label: string
  /** All connectors that the pill speaks for. */
  keys: string[]
  /** Place as a fraction of the connector's length. */
  at: number
}

const typeOf = (n: WorkflowNodeSpec | undefined, port = 'out'): string | null => {
  if (!n) return null
  const outs = nodeOutputs(n)
  const p = outs.find((x) => x.name === port) ?? outs[0]
  return p && p.type !== 'artifact' ? p.type : null
}

export function placePills(spec: WorkflowSpec, links: WfLink[], flow: FlowLayout, avoid: WfRect[]): Pill[] {
  const nodes = new Map(spec.nodes.map((n) => [n.id, n]))
  const edges = new Map(spec.edges.map((e) => [e.id, e]))
  // Wires of one type that share a cable, a source port or a member they feed
  // share one pill.
  const groups = new Set<{ label: string; keys: string[] }>()
  const owner = new Map<string, { label: string; keys: string[] }>()
  for (const l of links) {
    // The stage hands on what it got: one pill before it is enough.
    const e = l.edgeId !== undefined && !l.key.endsWith('#dn') ? edges.get(l.edgeId) : undefined
    const label = e && typeOf(nodes.get(e.from), e.fromPort)
    const r = flow.routes[l.key]
    if (!e || !label || !r) continue
    const marks = [`from ${e.from} ${e.fromPort ?? 'out'} ${label}`]
    if (r.cable) marks.push(`cable ${r.cable} ${label}`)
    if (l.key === e.id) marks.push(`to ${e.to} ${e.toPort ?? 'in'} ${label}`)
    const g = { label, keys: [l.key] }
    for (const other of new Set(marks.map((m) => owner.get(m)))) {
      if (!other) continue
      g.keys.unshift(...other.keys)
      groups.delete(other)
      for (const [m, o] of owner) if (o === other) owner.set(m, g)
    }
    for (const m of marks) owner.set(m, g)
    groups.add(g)
  }
  const segs = Object.values(flow.routes).flatMap((r) => r.points.slice(1).map((b, i) => ({ id: r.id, a: r.points[i], b })))
  const taken: WfRect[] = []
  return [...groups].map(({ label, keys }) => {
    // The middle wire of the ribbon carries it.
    const order = flow.routes[keys[0]].cable ? flow.cables.find((c) => c.id === flow.routes[keys[0]].cable)?.edges : undefined
    const sorted = order ? keys.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b)) : keys
    const key = sorted[sorted.length >> 1]
    const w = label.length * 5.6 + 18
    const spot = clearSpot(flow.routes[key], new Set(sorted), w, 20, segs, avoid, taken)
    taken.push(spot.box)
    return { key, label, keys: sorted, at: spot.at }
  })
}

function clearSpot(
  r: FlowRoute, own: Set<string>, w: number, h: number,
  segs: { id: string; a: FlowPoint; b: FlowPoint }[], avoid: WfRect[], taken: WfRect[]
): { at: number; box: WfRect } {
  const total = lengthOf(r.points)
  let best = { at: 0.5, box: boxAt(pointOn(r, 0.5), w, h) }
  let least = Infinity
  let before = 0
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1]
    const b = r.points[i]
    const len = Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
    const along = a.y === b.y ? w : h
    for (const t of [0.5, 0.38, 0.62, 0.26, 0.74, 0.15, 0.85]) {
      const box = boxAt({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, w, h)
      let c = Math.abs(t - 0.5) * 6 - Math.min(len, 200) / 40
      // Keep the corners and the arrowhead free.
      if (Math.min(t, 1 - t) * len < along / 2 + 6) c += 25
      for (const q of avoid) if (meet(box, q)) c += 400
      for (const q of taken) if (meet(box, q)) c += 200
      if (c >= least) continue
      for (const s of segs) {
        if (own.has(s.id)) continue
        if (Math.max(s.a.x, s.b.x) > box.x && Math.min(s.a.x, s.b.x) < box.x + box.w &&
          Math.max(s.a.y, s.b.y) > box.y && Math.min(s.a.y, s.b.y) < box.y + box.h) c += 12
      }
      if (c < least) { least = c; best = { at: (before + len * t) / total, box } }
    }
    before += len
  }
  return best
}

const boxAt = (p: FlowPoint, w: number, h: number): WfRect => ({ x: p.x - w / 2, y: p.y - h / 2, w, h })
const meet = (a: WfRect, b: WfRect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const lengthOf = (pts: FlowPoint[]) =>
  pts.slice(1).reduce((s, p, i) => s + Math.abs(p.x - pts[i].x) + Math.abs(p.y - pts[i].y), 0) || 1

/** The point at a fraction of a connector's length. */
export function pointOn(r: FlowRoute, at: number): FlowPoint {
  let left = lengthOf(r.points) * at
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1]
    const b = r.points[i]
    const len = Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
    if (left <= len && len > 0) return { x: a.x + ((b.x - a.x) * left) / len, y: a.y + ((b.y - a.y) * left) / len }
    left -= len
  }
  return r.points[r.points.length - 1]
}

/** The span of the connector's run across the flow at a point, for a lifted pill's leader. */
export function runAt(r: FlowRoute, p: FlowPoint, vertical: boolean): [number, number] | undefined {
  const [f, s] = vertical ? ['y', 'x'] as const : ['x', 'y'] as const
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1]
    const b = r.points[i]
    if (Math.abs(a[f] - b[f]) > 0.02 || Math.abs(a[f] - p[f]) > 0.02) continue
    const lo = Math.min(a[s], b[s])
    const hi = Math.max(a[s], b[s])
    if (hi > lo && p[s] >= lo && p[s] <= hi) return [lo, hi]
  }
  return undefined
}
