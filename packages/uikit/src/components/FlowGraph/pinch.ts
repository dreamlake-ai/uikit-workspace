/**
 * A clip that holds the wires of a ribbon together. The wires come in at their own
 * distance, bend towards the clip like something under tension, and part again behind it.
 */
import { ROPE } from './rope'
import type { FlowLayout, FlowPoint, FlowRoute } from './types'

export interface FlowPinchOptions {
  /** Width of the bundle in the clip, in wires with the gaps between them. Default 3. */
  lines?: number
  /** 0 lets the wires bend softly; 1 makes them swing out before they settle. Default 0.5. */
  tension?: number
  /** Length of the bend on each side of the clip, px. Default 26. */
  reach?: number
  /** Between two clips the wires are one twisted rope. With `false` they run in `lines` lanes. Default: true. */
  rope?: boolean
  /** Where a person put a clip, by its `key`: px from its own end of the stretch. */
  places?: FlowClipPlaces
}

export type FlowClipPlaces = Readonly<Record<string, number>>

export interface FlowClip {
  /** The same for this clip in each layout of the graph. */
  key: string
  cable: string
  edges: string[]
  /** The middle of the clip. */
  x: number
  y: number
  /** The wires run horizontally through it. */
  flat: boolean
  /** Across the wires, from outer edge to outer edge. */
  width: number
  /** It can go from `min` to `max` along the wires: not to a card, a corner or the other clip. */
  min: number
  max: number
  /** `place = (at - origin) * way`, with `at` the position along the wires. */
  origin: number
  way: 1 | -1
  /** The place that it has when nobody moved it. */
  home: number
}

/** A straight piece of rope, from `lo` to `hi` along the wires. */
export interface FlowRope {
  key: string
  cable: string
  edges: string[]
  flat: boolean
  at: number
  lo: number
  hi: number
}

/** A wire bends here: from `s` to `e` along its segment it stands at `to`. */
export interface WireBend {
  segment: number
  s: number
  e: number
  to: number
  /** Length of the bend before `s` and behind `e`. */
  reach: [number, number]
  tension: number
}

/** A clip needs this many wires more than its width. With fewer, nothing would bend. */
const SPARE = 2
const STROKE = 1.7
const SHORT = 64
/** A stretch with this much room between its two clips gets two. The wires stay together from one to the other. */
const TWO = 90
/** The shortest bend, and the least distance between two clips. */
const END = 12
const APART = 20
/** Points of one bend. */
const STEPS = 16

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

/** How much of the way to the clip a wire has gone: 1 in the clip, 0 at the end of the bend (`u` = 1). It ends flat. */
export function pullAt(u: number, tension: number): number {
  if (u >= 1) return 0
  const a = 4.6
  const b = 2 + 6 * tension
  const t = u * 1.25
  const swing = Math.exp(-a * t) * (Math.cos(b * t) + (a / b) * Math.sin(b * t))
  // The last part fades out, so that the wire meets its straight line without a step.
  return swing * (u > 0.7 ? 1 - ((u - 0.7) / 0.3) ** 2 : 1)
}

interface Run { id: string; segment: number; at: number; lo: number; hi: number; way: number }

/** The stretch where most wires of a run lie side by side, the longest one of these. `runs` go from low to high. */
function widest(runs: Run[], few: number) {
  const cuts = [...new Set(runs.flatMap((r) => [r.lo, r.hi]))].sort((a, b) => a - b)
  let best: { runs: Run[]; lo: number; hi: number } | undefined
  for (let i = 0; i + 1 < cuts.length; i++) {
    const inside = runs.filter((r) => r.lo <= cuts[i] && r.hi > cuts[i])
    if (inside.length < few) continue
    let j = i + 1
    while (j + 1 < cuts.length && inside.every((r) => r.hi > cuts[j])) j++
    const found = { runs: inside, lo: cuts[i], hi: Math.min(...inside.map((r) => r.hi)) }
    if (found.hi - found.lo < SHORT) continue
    // These wires may already lie side by side before, next to one that turns off at their edge.
    const [low, high] = [inside[0].at, inside[inside.length - 1].at]
    const between = runs.filter((r) => !inside.includes(r) && r.at > low && r.at < high)
    found.lo = Math.max(...inside.map((r) => r.lo), ...between.map((r) => r.hi).filter((v) => v <= found.lo))
    if (!best || inside.length > best.runs.length || (inside.length === best.runs.length && found.hi - found.lo > best.hi - best.lo)) best = found
  }
  return best
}

/** The same layout with its ribbons clipped together. The wires keep their ends and corners. */
export function pinchLayout(layout: FlowLayout, { lines = 3, tension = 0.5, reach = 26, rope = true, places = {} }: FlowPinchOptions = {}): { layout: FlowLayout; clips: FlowClip[]; ropes: FlowRope[] } {
  const clips: FlowClip[] = []
  const ropes: FlowRope[] = []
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
          return hi > lo ? [{ id, segment: i, at: flat ? a.y : a.x, lo, hi, way: Math.sign(v - u) }] : []
        })
      }).sort((a, b) => a.at - b.at)
      let group: Run[] = []
      let count = 0
      const close = () => {
        const best = widest(group, lines + SPARE)
        group = []
        if (!best) return
        const { runs: held, lo, hi } = best
        // From here on, distances are along the way that most wires go.
        const way = held.reduce((sum, r) => sum + r.way, 0) < 0 ? -1 : 1
        const [start, length] = [way > 0 ? lo : hi, hi - lo]
        const name = `${cable.id}:${flat ? 'h' : 'v'}${count++}`
        const near = Math.min(reach, length / 2)
        const place = (i: number, home: number) => places[`${name}:${i}`] ?? home
        const two = length - 2 * near >= TWO
        // The first clip is near the source of the wires, the second one where they part.
        const second = two ? length - clamp(place(1, near), END, length - END - APART) : length - END + APART
        const a = clamp(place(0, near), END, second - APART)
        const b = two ? second : a
        const mid = (held[0].at + held[held.length - 1].at) / 2
        const width = rope ? 0 : (lines - 1) * cable.gap
        const [s, e] = [start + way * a, start + way * b]
        held.forEach((r, i) => {
          // Each wire goes to one of a few lanes, so that the gaps between them stay.
          const to = rope ? mid : mid - width / 2 + Math.round((i * (lines - 1)) / (held.length - 1)) * cable.gap
          ;(bends[r.id] ??= []).push({
            segment: r.segment, s: Math.min(s, e), e: Math.max(s, e), to, tension,
            reach: way > 0 ? [Math.min(reach, a), Math.min(reach, length - b)] : [Math.min(reach, length - b), Math.min(reach, a)],
          })
        })
        const clip = (i: number, at: number, low: number, high: number) => {
          const [p, q] = [start + way * low, start + way * high]
          clips.push({
            key: `${name}:${i}`, cable: cable.id, edges: held.map((r) => r.id), x: flat ? at : mid, y: flat ? mid : at, flat,
            width: rope ? ROPE : width + STROKE, min: Math.min(p, q), max: Math.max(p, q),
            origin: i ? start + way * length : start, way: (i ? -way : way) as 1 | -1, home: near,
          })
        }
        if (rope && two) ropes.push({ key: name, cable: cable.id, edges: held.map((r) => r.id), flat, at: mid, lo: Math.min(s, e), hi: Math.max(s, e) })
        clip(0, s, END, two ? b - APART : length - END)
        if (two) clip(1, e, a + APART, length - END)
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
  return { layout: { ...layout, routes }, clips, ropes }
}

/** The points of a straight stretch that bends, without its first one. */
export function bendPoints(from: FlowPoint, to: FlowPoint, bends: WireBend[]): FlowPoint[] {
  const flat = Math.abs(from.y - to.y) <= Math.abs(from.x - to.x)
  const [u, v, at] = flat ? [from.x, to.x, from.y] : [from.y, to.y, from.x]
  const way = Math.sign(v - u) || 1
  const out: FlowPoint[] = []
  for (const b of [...bends].sort((p, q) => (p.s - q.s) * way)) {
    const [first, last] = way > 0 ? [b.s, b.e] : [b.e, b.s]
    const [before, behind] = way > 0 ? b.reach : [b.reach[1], b.reach[0]]
    for (let k = -STEPS; k <= STEPS; k++) {
      const s = (k < 0 ? first : last) + (way * k * (k < 0 ? before : behind)) / STEPS
      if (!k && first !== last) out.push(flat ? { x: first, y: b.to } : { x: b.to, y: first })
      if ((s - u) * way <= 0 || (v - s) * way <= 0) continue
      const a = at + (b.to - at) * pullAt(Math.abs(k) / STEPS, b.tension)
      out.push(flat ? { x: s, y: a } : { x: a, y: s })
    }
  }
  out.push(to)
  return out
}
