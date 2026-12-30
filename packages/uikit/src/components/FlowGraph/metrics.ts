/** Numbers for the quality of a routed graph. Used by the tests and the docs. */
import type { FlowPoint, FlowRect } from './types'

export interface FlowMetrics {
  /** Connector stretches inside a card, its own two included. */
  throughCards: number
  /** Pairs of connectors that share a stretch of one line. */
  overlaps: number
  crossings: number
  cardOverlaps: number
  bends: number
  /** Total length of all connectors. */
  length: number
}

interface Seg { edge: number; flat: boolean; at: number; lo: number; hi: number }

export function measureFlow(lines: FlowPoint[][], rects: FlowRect[]): FlowMetrics {
  const segs: Seg[] = []
  let bends = 0
  let length = 0
  lines.forEach((pts, edge) => {
    bends += Math.max(0, pts.length - 2)
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i]
      const b = pts[i + 1]
      length += Math.hypot(a.x - b.x, a.y - b.y)
      if (Math.abs(a.x - b.x) < 0.02 && Math.abs(a.y - b.y) < 0.02) continue
      const flat = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x)
      segs.push(flat
        ? { edge, flat, at: (a.y + b.y) / 2, lo: Math.min(a.x, b.x), hi: Math.max(a.x, b.x) }
        : { edge, flat, at: (a.x + b.x) / 2, lo: Math.min(a.y, b.y), hi: Math.max(a.y, b.y) })
    }
  })
  let throughCards = 0
  for (const s of segs) for (const r of rects) {
    const [p0, p1, q0, q1] = s.flat ? [r.y, r.y + r.h, r.x, r.x + r.w] : [r.x, r.x + r.w, r.y, r.y + r.h]
    if (s.at > p0 + 0.5 && s.at < p1 - 0.5 && s.lo < q1 - 0.5 && s.hi > q0 + 0.5) throughCards++
  }
  let crossings = 0
  const pairs = new Set<number>()
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const a = segs[i]
    const b = segs[j]
    if (a.edge === b.edge) continue
    if (a.flat !== b.flat) {
      if (a.at > b.lo && a.at < b.hi && b.at > a.lo && b.at < a.hi) crossings++
    } else if (Math.abs(a.at - b.at) < 1 && Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) > 1) {
      pairs.add(a.edge * lines.length + b.edge)
    }
  }
  let cardOverlaps = 0
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i]
    const b = rects[j]
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) cardOverlaps++
  }
  return { throughCards, overlaps: pairs.size, crossings, cardOverlaps, bends, length: Math.round(length) }
}
