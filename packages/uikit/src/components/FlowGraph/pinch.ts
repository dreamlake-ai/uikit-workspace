/**
 * A clip that holds the wires of a ribbon together. The wires come in at their own
 * distance, bend towards the clip like something under tension, and part again behind it.
 */
import type { FlowLayout, FlowPoint, FlowRoute } from './types'

export interface FlowPinchOptions {
  /** Width of the bundle in the clip, in wires with the gaps between them. Default 3. */
  lines?: number
  /** 0 lets the wires bend softly; 1 makes them swing out before they settle. Default 0.5. */
  tension?: number
  /** Length of the bend on each side of the clip, px. Default 46. */
  reach?: number
}

export interface FlowClip {
  cable: string
  edges: string[]
  /** The middle of the clip. */
  x: number
  y: number
  /** The wires run horizontally through it. */
  flat: boolean
  /** Across the wires, from outer edge to outer edge. */
  width: number
}

/** A wire bends here: from `s` to `e` along its segment it stands `c` times as far from `mid` as before. */
export interface WireBend { segment: number; s: number; e: number; mid: number; c: number; reach: number; tension: number }

/** A clip needs this many wires more than its width. With fewer, nothing would bend. */
const SPARE = 2
const STROKE = 1.7
const SHORT = 64
/** A stretch with this much room between its two clips gets two. The wires stay together from one to the other. */
const TWO = 90

/** How far a wire stands from the middle, 0…1 from the clip outwards. It starts and ends flat. */
export function bendAt(u: number, c: number, tension: number): number {
  if (u >= 1) return 1
  const a = 4.6
  const b = 2 + 6 * tension
  const t = u * 1.25
  const swing = Math.exp(-a * t) * (Math.cos(b * t) + (a / b) * Math.sin(b * t))
  // The last part fades out, so that the wire meets its straight line without a step.
  const fade = u > 0.7 ? 1 - ((u - 0.7) / 0.3) ** 2 : 1
  return 1 - (1 - c) * swing * fade
}

interface Run { id: string; segment: number; at: number; lo: number; hi: number }

/** The stretch where most wires of a run lie side by side, the longest one of these. */
function widest(runs: Run[], reach: number, few: number) {
  const cuts = [...new Set(runs.flatMap((r) => [r.lo, r.hi]))].sort((a, b) => a - b)
  let best: { runs: Run[]; lo: number; hi: number } | undefined
  for (let i = 0; i + 1 < cuts.length; i++) {
    const inside = runs.filter((r) => r.lo <= cuts[i] && r.hi > cuts[i])
    if (inside.length < few) continue
    let j = i + 1
    while (j + 1 < cuts.length && inside.every((r) => r.hi > cuts[j])) j++
    const found = { runs: inside, lo: cuts[i], hi: Math.min(...inside.map((r) => r.hi)) }
    if (found.hi - found.lo < Math.min(SHORT, reach * 2)) continue
    if (!best || inside.length > best.runs.length || (inside.length === best.runs.length && found.hi - found.lo > best.hi - best.lo)) best = found
  }
  return best
}

/** The same layout with its ribbons clipped together. The wires keep their ends and corners. */
export function pinchLayout(layout: FlowLayout, { lines = 3, tension = 0.5, reach = 46 }: FlowPinchOptions = {}): { layout: FlowLayout; clips: FlowClip[] } {
  const clips: FlowClip[] = []
  const bends: Record<string, WireBend[]> = {}
  for (const cable of layout.cables) {
    if (cable.expanded) continue
    for (const flat of [true, false]) {
      const runs = cable.edges.flatMap((id): Run[] => {
        const { points, radii } = layout.routes[id] ?? { points: [], radii: [] }
        return points.slice(1).flatMap((b, i): Run[] => {
          const a = points[i]
          if (Math.abs(flat ? a.y - b.y : a.x - b.x) > 0.02) return []
          const [u, v] = flat ? [a.x, b.x] : [a.y, b.y]
          // The corners at both ends stay as they are.
          const [ru, rv] = [radii[i - 1] ?? 0, radii[i] ?? 0]
          const [lo, hi] = u < v ? [u + ru, v - rv] : [v + rv, u - ru]
          return hi > lo ? [{ id, segment: i, at: flat ? a.y : a.x, lo, hi }] : []
        })
      }).sort((a, b) => a.at - b.at)
      let group: Run[] = []
      const close = () => {
        const best = widest(group, reach, lines + SPARE)
        group = []
        if (!best) return
        const at = best.runs.map((r) => r.at)
        const [low, high] = [Math.min(...at), Math.max(...at)]
        const full = high - low
        const held = Math.min(full, (lines - 1) * cable.gap)
        const mid = (low + high) / 2
        const half = Math.min(reach, (best.hi - best.lo) / 2)
        const two = best.hi - best.lo - 2 * half >= TWO
        const middle = (best.lo + best.hi) / 2
        const [s, e] = two ? [best.lo + half, best.hi - half] : [middle, middle]
        if (full > held) for (const r of best.runs) (bends[r.id] ??= []).push({ segment: r.segment, s, e, mid, c: held / full, reach: half, tension })
        for (const c of two ? [s, e] : [s])
          clips.push({ cable: cable.id, edges: best.runs.map((r) => r.id), x: flat ? c : mid, y: flat ? mid : c, flat, width: held + STROKE })
      }
      for (const r of runs) {
        if (group.length && r.at - group[group.length - 1].at > cable.gap * 1.6) close()
        group.push(r)
      }
      close()
    }
  }
  const routes: Record<string, FlowRoute> = { ...layout.routes }
  for (const [id, list] of Object.entries(bends)) routes[id] = { ...routes[id], bends: list }
  return { layout: { ...layout, routes }, clips }
}

/** The points of a straight stretch that bends, without its first one. */
export function bendPoints(from: FlowPoint, to: FlowPoint, bends: WireBend[]): FlowPoint[] {
  const flat = Math.abs(from.y - to.y) <= Math.abs(from.x - to.x)
  const [u, v, at] = flat ? [from.x, to.x, from.y] : [from.y, to.y, from.x]
  const way = Math.sign(v - u) || 1
  const point = (s: number, a: number) => (flat ? { x: s, y: a } : { x: a, y: s })
  const out: FlowPoint[] = []
  for (const b of [...bends].sort((p, q) => (p.s - q.s) * way)) {
    const [near, far] = way > 0 ? [b.s, b.e] : [b.e, b.s]
    for (let k = -20; k <= 20; k++) {
      const s = (k < 0 ? near : far) + (way * k * b.reach) / 20
      if (!k && near !== far) out.push(point(near, b.mid + (at - b.mid) * b.c))
      if ((s - u) * way <= 0 || (v - s) * way <= 0) continue
      out.push(point(s, b.mid + (at - b.mid) * bendAt(Math.abs(k) / 20, b.c, b.tension)))
    }
  }
  out.push(to)
  return out
}
