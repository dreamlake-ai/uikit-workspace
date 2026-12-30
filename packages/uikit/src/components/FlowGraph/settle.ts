/**
 * A graph that grows keeps its cards near their places, and pays for that with
 * more crossings and longer wires than a fresh layout has. These functions say
 * when the difference is worth one move of all cards.
 */
import { shiftLayout } from './geometry'
import { measureFlow } from './metrics'
import type { FlowLayout } from './types'

/** One number for how hard a routed graph is to read: wire length in px, plus a price per crossing and bend. */
export function flowCost(l: FlowLayout): number {
  const m = measureFlow(Object.values(l.routes).map((r) => r.points), [])
  return m.length + 80 * m.crossings + 12 * m.bends
}

/**
 * `fresh`, put where `now` stands, when it is clearly easier to read; else null.
 * `gain` is the part of the cost that it has to save.
 */
export function settleLayout(now: FlowLayout, fresh: FlowLayout, gain = 0.12): FlowLayout | null {
  if (now.orientation !== fresh.orientation || flowCost(fresh) >= flowCost(now) * (1 - gain)) return null
  const ids = Object.keys(fresh.nodes).filter((id) => now.nodes[id])
  const middle = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1] ?? 0
  return shiftLayout(
    fresh,
    middle(ids.map((id) => now.nodes[id].x - fresh.nodes[id].x)),
    middle(ids.map((id) => now.nodes[id].y - fresh.nodes[id].y)),
  )
}
