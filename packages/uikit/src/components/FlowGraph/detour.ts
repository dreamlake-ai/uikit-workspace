/**
 * Connectors for cards that stand where a person put them. The layered engine
 * knows only its own places; here each connector looks for its own way between
 * the cards, and keeps off the lines that other connectors already use.
 */
import { markRibbons, setRadii, straighten } from './geometry'
import type { FlowEdge, FlowLayout, FlowOrientation, FlowPoint, FlowRect, FlowReserve, FlowRoute } from './types'

interface P { f: number; s: number }
interface Box { f0: number; s0: number; f1: number; s1: number }
/** A straight stretch in use: `at` across, `lo`…`hi` along. */
interface Used { at: number; lo: number; hi: number }

/** A connector to route; `lead` is its start when that is not on the card's far face. */
interface Again { r: FlowRoute; lead?: P; from: P; to: P }

const LEAD = 14
const AIR = 12
const BEND = 40
const CROSS = 24
const NEAR = 3

/** The reserved spaces that wires go around. One that a card's own wires leave through is not among them. */
export function reserved(
  nodes: { id: string; reserve?: FlowReserve }[], orientation: FlowOrientation
): Record<string, FlowReserve> | undefined {
  const all: [string, FlowReserve][] = []
  for (const { id, reserve: { right = 0, bottom = 0 } = {} } of nodes) {
    if (orientation === 'horizontal' ? bottom : bottom && !right) all.push([id, { bottom }])
    else if (orientation === 'vertical' && right) all.push([id, { right }])
  }
  return all.length ? Object.fromEntries(all) : undefined
}

/** A card with its reserved space. */
const wholeOf = (layout: Pick<FlowLayout, 'reserve'>, id: string, r: FlowRect): FlowRect => {
  const more = layout.reserve?.[id]
  return more ? { x: r.x, y: r.y, w: r.w + (more.right ?? 0), h: r.h + (more.bottom ?? 0) } : r
}

/** Put cards at other places and route again what that touches. */
export function moveCards(layout: FlowLayout, places: Record<string, FlowPoint>): FlowLayout {
  const nodes = { ...layout.nodes }
  const moved = new Set<string>()
  for (const [id, p] of Object.entries(places)) {
    const r = nodes[id]
    if (!r || (Math.abs(r.x - p.x) < 0.01 && Math.abs(r.y - p.y) < 0.01)) continue
    nodes[id] = { ...r, x: p.x, y: p.y }
    moved.add(id)
  }
  if (!moved.size) return layout
  const flat = layout.orientation === 'horizontal'
  const toFlow = (p: FlowPoint): P => (flat ? { f: p.x, s: p.y } : { f: p.y, s: p.x })
  const hit = [...moved].map((id) => boxOf(wholeOf(layout, id, nodes[id]), flat, 6))
  const routes: Record<string, FlowRoute> = {}
  const again: Again[] = []
  for (const [id, r] of Object.entries(layout.routes)) {
    const pts = r.points.map(toFlow)
    const touched = moved.has(r.from) || moved.has(r.to) ||
      pts.some((p, i) => i > 0 && hit.some((b) => through(b, pts[i - 1], p)))
    if (!touched) { routes[id] = { ...r }; continue }
    const shift = (card: string, p: FlowPoint) => toFlow({
      x: p.x + nodes[card].x - layout.nodes[card].x, y: p.y + nodes[card].y - layout.nodes[card].y,
    })
    // A wire that leaves from the card's side keeps its first turn.
    const [a, b, c] = pts
    if (c && Math.abs(a.f - b.f) + Math.abs(a.s - b.s) < 0.02 && Math.abs(b.f - c.f) < 0.02) {
      const start = shift(r.from, r.points[0])
      again.push({ r, lead: start, from: shift(r.from, r.points[2]), to: shift(r.to, r.points[r.points.length - 1]) })
      continue
    }
    again.push({ r, from: shift(r.from, r.points[0]), to: shift(r.to, r.points[r.points.length - 1]) })
  }
  return finish(layout, nodes, routes, again)
}

/** Route a graph whose cards the host has placed itself. */
export function routeCards(
  nodes: Record<string, FlowRect & { reserve?: FlowReserve }>, edges: FlowEdge[], orientation: FlowOrientation = 'horizontal'
): FlowLayout {
  const flat = orientation === 'horizontal'
  const list = edges.filter((e) => nodes[e.from] && nodes[e.to])
  const mid = (id: string) => (flat ? nodes[id].y + nodes[id].h / 2 : nodes[id].x + nodes[id].w / 2)
  const place = new Map<string, number>()
  for (const dir of ['from', 'to'] as const) {
    const faces = new Map<string, FlowEdge[]>()
    for (const e of list) faces.set(e[dir], [...(faces.get(e[dir]) ?? []), e])
    for (const [id, on] of faces) {
      const other = dir === 'from' ? 'to' as const : 'from' as const
      on.sort((a, b) => mid(a[other]) - mid(b[other]))
      const size = flat ? nodes[id].h : nodes[id].w
      const gap = Math.min(12, (size - 16) / Math.max(1, on.length - 1))
      on.forEach((e, i) => place.set(`${dir}:${e.id}`, mid(id) + (i - (on.length - 1) / 2) * gap))
    }
  }
  const again = list.map((e) => {
    const a = nodes[e.from]
    const b = nodes[e.to]
    return {
      r: { id: e.id, from: e.from, to: e.to, points: [], radii: [], back: flat ? b.x < a.x : b.y < a.y, ...(e.state && { state: e.state }) } as FlowRoute,
      from: { f: flat ? a.x + a.w : a.y + a.h, s: place.get(`from:${e.id}`)! },
      to: { f: flat ? b.x : b.y, s: place.get(`to:${e.id}`)! },
    }
  })
  const reserve = reserved(Object.entries(nodes).map(([id, n]) => ({ id, reserve: n.reserve })), orientation)
  const empty: FlowLayout = { orientation, nodes, ...(reserve && { reserve }), routes: {}, cables: [], bounds: { x: 0, y: 0, w: 0, h: 0 } }
  return finish(empty, nodes, {}, again)
}

function finish(
  layout: FlowLayout, nodes: Record<string, FlowRect>, routes: Record<string, FlowRoute>,
  again: Again[]
): FlowLayout {
  const flat = layout.orientation === 'horizontal'
  const along: Used[] = []
  const across: Used[] = []
  const use = (pts: P[]) => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]
      const b = pts[i]
      if (Math.abs(a.s - b.s) < 0.02) along.push({ at: a.s, lo: Math.min(a.f, b.f), hi: Math.max(a.f, b.f) })
      else across.push({ at: a.f, lo: Math.min(a.s, b.s), hi: Math.max(a.s, b.s) })
    }
  }
  for (const r of Object.values(routes)) use(r.points.map((p) => (flat ? { f: p.x, s: p.y } : { f: p.y, s: p.x })))
  const whole = Object.entries(nodes).map(([id, r]) => wholeOf(layout, id, r))
  const boxes = whole.map((r) => boxOf(r, flat, 0))
  again.sort((a, b) => dist(a.from, a.to) - dist(b.from, b.to))
  const lanes = Math.min(4, 1 + Math.ceil(again.length / 3))
  for (const { r, lead, from, to } of again) {
    const line = findWay(from, to, boxes, along, across, lanes)
    if (lead) line.unshift(lead)
    use(line)
    const points = straighten(line.map((p) => (flat ? { x: p.f, y: p.s } : { x: p.s, y: p.f })))
    if (lead) points.unshift({ ...points[0] })
    routes[r.id] = { ...r, points, radii: [], shared: undefined }
  }
  const sorted: Record<string, FlowRoute> = {}
  for (const id of Object.keys(layout.routes)) sorted[id] = routes[id]
  Object.assign(sorted, routes)
  const cables = layout.cables.map((c) => ({ ...c }))
  setRadii(sorted, cables)
  markRibbons(sorted, cables)
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const r of whole) {
    x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h)
  }
  for (const r of Object.values(sorted)) for (const p of r.points) {
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y)
  }
  const bounds = x1 >= x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : layout.bounds
  return { ...layout, nodes, routes: sorted, cables, bounds }
}

const dist = (a: P, b: P) => Math.abs(a.f - b.f) + Math.abs(a.s - b.s)

function boxOf(r: FlowRect, flat: boolean, air: number): Box {
  return flat
    ? { f0: r.x - air, f1: r.x + r.w + air, s0: r.y - air, s1: r.y + r.h + air }
    : { f0: r.y - air, f1: r.y + r.h + air, s0: r.x - air, s1: r.x + r.w + air }
}

const through = (b: Box, p: P, q: P) =>
  Math.max(p.f, q.f) > b.f0 + 0.01 && Math.min(p.f, q.f) < b.f1 - 0.01 &&
  Math.max(p.s, q.s) > b.s0 + 0.01 && Math.min(p.s, q.s) < b.s1 - 0.01

/** A* on the lines beside the cards. */
function findWay(from: P, to: P, boxes: Box[], along: Used[], across: Used[], lanes: number): P[] {
  const room = to.f - from.f
  const lead = room > 0 && room < LEAD * 2 + 4 ? Math.max(1, room / 2 - 1) : LEAD
  const a = { f: from.f + lead, s: from.s }
  const b = { f: to.f - lead, s: to.s }
  // Only when cards leave no room at all may it share a line with another wire.
  for (const [reach, air, share] of [[160, AIR, false], [Infinity, AIR, false], [Infinity, 3, false], [Infinity, 0, false], [Infinity, 0, true]] as const) {
    const keep = Math.min(air, lead - 0.5)
    const view = {
      f0: Math.min(a.f, b.f) - reach, f1: Math.max(a.f, b.f) + reach,
      s0: Math.min(a.s, b.s) - reach, s1: Math.max(a.s, b.s) + reach,
    }
    const near = boxes.filter((c) => c.f0 < view.f1 && c.f1 > view.f0 && c.s0 < view.s1 && c.s1 > view.s0)
    const line = search(a, b, near, along, across, Math.max(0, keep), lanes, share)
    if (line) return [from, ...line, to]
  }
  const mid = room > 0 ? (from.f + to.f) / 2 : a.f
  return [from, { f: mid, s: from.s }, { f: mid, s: to.s }, to]
}

function search(a: P, b: P, cards: Box[], along: Used[], across: Used[], air: number, lanes: number, share: boolean): P[] | null {
  const boxes = cards.map((c) => ({ f0: c.f0 - air, f1: c.f1 + air, s0: c.s0 - air, s1: c.s1 + air }))
  const fs = new Set([a.f, b.f, (a.f + b.f) / 2])
  const ss = new Set([a.s, b.s])
  for (const c of boxes) for (let k = 0; k < lanes; k++) {
    fs.add(c.f0 - k * 5); fs.add(c.f1 + k * 5)
    ss.add(c.s0 - k * 5); ss.add(c.s1 + k * 5)
  }
  const F = [...fs].sort((x, y) => x - y)
  const S = [...ss].sort((x, y) => x - y)
  const nf = F.length
  const ns = S.length
  const usedS = S.map((v) => along.filter((u) => Math.abs(u.at - v) < NEAR))
  const usedF = F.map((v) => across.filter((u) => Math.abs(u.at - v) < NEAR))
  const inS = S.map((v) => boxes.filter((c) => v > c.s0 + 0.01 && v < c.s1 - 0.01))
  const inF = F.map((v) => boxes.filter((c) => v > c.f0 + 0.01 && v < c.f1 - 0.01))
  const hitsS = S.map((v) => across.filter((u) => v > u.lo && v < u.hi))
  const hitsF = F.map((v) => along.filter((u) => v > u.lo && v < u.hi))
  /** Cost of a step from grid line i to the next one, or Infinity. */
  const step = (flat: boolean, i: number, j: number): number => {
    const lo = flat ? F[i] : S[j]
    const hi = flat ? F[i + 1] : S[j + 1]
    for (const c of flat ? inS[j] : inF[i]) if ((flat ? c.f0 : c.s0) < hi - 0.01 && (flat ? c.f1 : c.s1) > lo + 0.01) return Infinity
    let c = hi - lo
    for (const u of flat ? usedS[j] : usedF[i]) if (u.lo < hi && u.hi > lo) { if (!share) return Infinity; c += 200 }
    for (const u of flat ? hitsS[j] : hitsF[i]) if (u.at > lo && u.at <= hi) c += CROSS
    return c
  }
  const memo = [new Float32Array(nf * ns).fill(-1), new Float32Array(nf * ns).fill(-1)]
  const cost = (flat: boolean, i: number, j: number) => {
    const m = memo[flat ? 0 : 1]
    const k = i * ns + j
    return m[k] >= 0 ? m[k] : (m[k] = step(flat, i, j))
  }
  const start = (F.indexOf(a.f) * ns + S.indexOf(a.s)) * 4
  const goal = F.indexOf(b.f) * ns + S.indexOf(b.s)
  const best = new Float64Array(nf * ns * 4).fill(Infinity)
  const prev = new Int32Array(nf * ns * 4).fill(-1)
  const heap: [number, number][] = []
  const push = (p: number, v: number) => {
    let i = heap.push([p, v]) - 1
    while (i > 0) {
      const q = (i - 1) >> 1
      if (heap[q][0] <= p) break
      heap[i] = heap[q]; i = q
    }
    heap[i] = [p, v]
  }
  const pop = () => {
    const top = heap[0]
    const last = heap.pop()!
    if (heap.length) {
      let i = 0
      for (;;) {
        let c = 2 * i + 1
        if (c >= heap.length) break
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++
        if (heap[c][0] >= last[0]) break
        heap[i] = heap[c]; i = c
      }
      heap[i] = last
    }
    return top
  }
  // Directions: 0 +f, 1 +s, 2 −f, 3 −s. The wire leaves and arrives along +f.
  best[start] = 0
  push(0, start)
  while (heap.length) {
    const [, v] = pop()
    const cell = v >> 2
    const dir = v & 3
    const g = best[v]
    if (cell === goal && dir === 0) {
      const line: P[] = []
      for (let k = v; k >= 0; k = prev[k]) line.push({ f: F[Math.floor((k >> 2) / ns)], s: S[(k >> 2) % ns] })
      return line.reverse()
    }
    const i = Math.floor(cell / ns)
    const j = cell % ns
    for (let d = 0; d < 4; d++) {
      if (d === (dir ^ 2)) continue
      const ni = i + (d === 0 ? 1 : d === 2 ? -1 : 0)
      const nj = j + (d === 1 ? 1 : d === 3 ? -1 : 0)
      if (ni < 0 || nj < 0 || ni >= nf || nj >= ns) continue
      const c = d % 2 === 0 ? cost(true, Math.min(i, ni), j) : cost(false, i, Math.min(j, nj))
      if (c === Infinity) continue
      const n = (ni * ns + nj) * 4 + d
      const t = g + c + (d === dir ? 0 : BEND)
      if (t >= best[n]) continue
      best[n] = t
      prev[n] = v
      const h = Math.abs(F[ni] - b.f) + Math.abs(S[nj] - b.s) + (d === 0 && nj === goal % ns ? 0 : BEND)
      push(t + h, n)
    }
  }
  return null
}

/** A connector's jog as a fraction of the distance between its two cards. */
export function bendOf(layout: FlowLayout, id: string): number | null {
  const r = layout.routes[id]
  const jog = r && mainJog(r, layout.orientation)
  if (!jog) return null
  const k = layout.orientation === 'horizontal' ? 'x' : 'y'
  const span = r.points[r.points.length - 1][k] - r.points[0][k]
  return Math.abs(span) < 1 ? null : (r.points[jog][k] - r.points[0][k]) / span
}

/** Index of the first point of the longest run across the flow. */
function mainJog(r: FlowRoute, orientation: FlowOrientation): number {
  const s = orientation === 'horizontal' ? 'y' : 'x'
  let best = 0
  let size = 0
  for (let i = 1; i + 2 < r.points.length; i++) {
    const d = Math.abs(r.points[i + 1][s] - r.points[i][s])
    if (d > size) { size = d; best = i }
  }
  return best
}

/** Move the jog of single connectors along the flow. It stops before a card. */
export function bendRoutes(layout: FlowLayout, bends: Record<string, number>): FlowLayout {
  const f = layout.orientation === 'horizontal' ? 'x' : 'y'
  const s = f === 'x' ? 'y' : 'x'
  const [fl, sl] = f === 'x' ? ['w', 'h'] as const : ['h', 'w'] as const
  let routes = layout.routes
  for (const [id, frac] of Object.entries(bends)) {
    const r = routes[id]
    const i = r ? mainJog(r, layout.orientation) : 0
    if (!i) continue
    const pts = r.points.map((p) => ({ ...p }))
    const n = pts.length - 1
    const at = pts[i][f]
    const lo0 = Math.min(pts[i][s], pts[i + 1][s])
    const hi0 = Math.max(pts[i][s], pts[i + 1][s])
    // Between the points before and after, unless the wire turns back there.
    let lo = -Infinity
    let hi = Infinity
    for (const e of [i - 1, i + 2]) {
      const v = pts[e][f]
      const air = e === 0 || e === n ? 10 : 1
      if (v < at) lo = Math.max(lo, v + air)
      else hi = Math.min(hi, v - air)
    }
    for (const [card, rect] of Object.entries(layout.nodes)) {
      const c = wholeOf(layout, card, rect)
      if (c[s] - 6 >= hi0 || c[s] + c[sl] + 6 <= lo0) continue
      if (c[f] + c[fl] <= at + 0.01) lo = Math.max(lo, c[f] + c[fl] + 6)
      else if (c[f] >= at - 0.01) hi = Math.min(hi, c[f] - 6)
    }
    if (lo > hi) continue
    const want = pts[0][f] + (pts[n][f] - pts[0][f]) * frac
    const to = Math.max(lo, Math.min(hi, want))
    pts[i][f] = to
    pts[i + 1][f] = to
    if (routes === layout.routes) routes = { ...routes }
    routes[id] = { ...r, points: straighten(pts) }
  }
  if (routes === layout.routes) return layout
  const cables = layout.cables.map((c) => ({ ...c }))
  const next = Object.fromEntries(Object.entries(routes).map(([id, r]) => [id, { ...r }]))
  setRadii(next, cables)
  markRibbons(next, cables)
  return { ...layout, routes: next, cables }
}
