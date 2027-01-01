/** Which connectors cross, and which of them must wait while cards move. */
import { mixLayouts } from './geometry'
import type { FlowLayout, FlowRoute } from './types'

interface Seg { id: string; at: number; lo: number; hi: number }

const NEAR = 0.5

function segments(routes: FlowRoute[]) {
  const flat: Seg[] = []
  const steep: Seg[] = []
  for (const { id, points } of routes) {
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i]
      const b = points[i + 1]
      const dx = Math.abs(a.x - b.x)
      const dy = Math.abs(a.y - b.y)
      if (dx < NEAR && dy < NEAR) continue
      if (dy < NEAR) flat.push({ id, at: a.y, lo: Math.min(a.x, b.x), hi: Math.max(a.x, b.x) })
      else if (dx < NEAR) steep.push({ id, at: a.x, lo: Math.min(a.y, b.y), hi: Math.max(a.y, b.y) })
    }
  }
  return { flat, steep }
}

/** Pairs of connectors that cross in a picture, each as `a|b` with the names in order. */
export function crossings(layout: Pick<FlowLayout, 'routes'>): Map<string, [string, string]> {
  const found = new Map<string, [string, string]>()
  const { flat, steep } = segments(Object.values(layout.routes))
  steep.sort((a, b) => a.at - b.at)
  const from = (x: number) => {
    let lo = 0
    let hi = steep.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (steep[mid].at < x) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  for (const h of flat) {
    for (let i = from(h.lo + NEAR); i < steep.length && steep[i].at < h.hi - NEAR; i++) {
      const v = steep[i]
      if (v.id === h.id || h.at <= v.lo + NEAR || h.at >= v.hi - NEAR) continue
      const pair: [string, string] = h.id < v.id ? [h.id, v.id] : [v.id, h.id]
      found.set(pair.join('|'), pair)
    }
  }
  return found
}

/** The moments of a glide to look at, as parts of its way. */
const LOOKS = [0.01, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.96]

/**
 * Connectors that would cross others only while the cards move from `a` to `b`.
 * As few as possible wait: without them no pair crosses that does not cross in `b`.
 */
export function waitingWires(a: FlowLayout, b: FlowLayout): ReadonlySet<string> {
  const waiting = new Set<string>()
  if (a === b || a.orientation !== b.orientation) return waiting
  const meant = crossings(b)
  const pairs = new Map<string, [string, string]>()
  for (const t of LOOKS) for (const [key, pair] of crossings(mixLayouts(a, b, t))) if (!meant.has(key)) pairs.set(key, pair)
  while (pairs.size) {
    const count = new Map<string, number>()
    for (const pair of pairs.values()) for (const id of pair) count.set(id, (count.get(id) ?? 0) + 1)
    // Of two that are equal, the newer one waits.
    let worst = ''
    let most = 0
    for (const [id, n] of count) {
      const score = n * 2 + (a.routes[id] ? 0 : 1)
      if (score > most) { most = score; worst = id }
    }
    waiting.add(worst)
    for (const [key, pair] of pairs) if (pair.includes(worst)) pairs.delete(key)
  }
  return waiting
}

/** The picture without some connectors. They are not gone: they wait for their place. */
export function without(layout: FlowLayout, waiting: ReadonlySet<string>): FlowLayout {
  if (!waiting.size) return layout
  return {
    ...layout,
    waiting,
    routes: Object.fromEntries(Object.entries(layout.routes).filter(([id]) => !waiting.has(id))),
    cables: layout.cables.flatMap((c) => {
      const edges = c.edges.filter((id) => !waiting.has(id))
      return edges.length === c.edges.length ? [c] : edges.length > 1 ? [{ ...c, edges }] : []
    }),
  }
}
