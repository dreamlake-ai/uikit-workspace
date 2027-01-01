/**
 * layoutFlow — places the cards of a directed graph and routes all its edges.
 *
 *  1. Layers: longest path, cycles opened at the edge that closes them, sources
 *     pulled to their consumers.
 *  2. Cables: edges that travel together are grouped, and one lane carries the
 *     whole group past the cards of each layer in between.
 *  3. Order: few crossings (median sweeps and swaps).
 *  4. Places: chains stay straight (Brandes & Köpf).
 *  5. Tracks: all wires of a gap between two layers are assigned together.
 *
 * With `previous`, steps 1 and 3 start from the layout on screen: what is there
 * keeps its layer and its order, and the result is moved to where it was.
 */
import { routeChannel, type Net } from './channel'
import { markRibbons, setRadii, straighten } from './geometry'
import { layerGraph, orderRows, type Item } from './order'
import { reserved } from './detour'
import { placeRows, separateRows, straightenRows } from './place'
import type {
  FlowCable, FlowEdge, FlowLayout, FlowLayoutInput, FlowNode, FlowPoint, FlowRect, FlowRoute,
} from './types'

/** Between wires that are not in one cable: at a card, in a layer, in a gap. */
const PORT_GAP = 12
const LANE_GAP = 14
const TRACK_GAP = 12
/** Between a card and a wire that passes it. */
const CARD_AIR = 20
/** Straight part at a card, before the first and after the last track. */
const LEAD = 18
const TAIL = 22
/** From the side of a card to the first wire that leaves there, and from the lower corner up to it. */
const SIDE_AIR = 14
/** Furthest an update moves a card across the flow, unless a new card needs the room. */
const STEP = 150
/** Between parts of the graph that are not connected. */
const PART_GAP = 56

interface Cable { id: string; name?: string; kind: FlowCable['kind']; gap: number; wires: number[] }
interface Wire {
  edge: FlowEdge
  from: number
  to: number
  back: boolean
  cable: Cable | null
  /** Rank in its cable. */
  rank: number
  chain: Item[]
  /** It leaves from the card's side, this far above the card's far face. */
  side?: number
}
/** A card in flow coordinates: `f` along the flow, `s` across it. */
interface Card { node: FlowNode; f: number; s: number; rf: number; rs: number; in?: Map<string, number>; out?: Map<string, number> }

interface Part { rects: Map<string, { f: number; s: number }>; wires: Wire[]; lines: { f: number; s: number }[][]; cables: Cable[]; box: Box; known: boolean }
interface Box { f0: number; s0: number; f1: number; s1: number }

export function layoutFlow(input: FlowLayoutInput): FlowLayout {
  const orientation = input.orientation ?? 'horizontal'
  const flat = orientation === 'horizontal'
  const nodeGap = input.nodeGap ?? 40
  const previous = input.previous && input.previous.orientation === orientation ? input.previous : null

  const seen = new Set<string>()
  const nodes = input.nodes.filter((n) => !seen.has(n.id) && seen.add(n.id))
  const at = new Map(nodes.map((n, i) => [n.id, i]))
  const edgeIds = new Set<string>()
  const edges = input.edges.filter((e) => at.has(e.from) && at.has(e.to) && !edgeIds.has(e.id) && edgeIds.add(e.id))

  const cards: Card[] = nodes.map((node) => {
    const right = node.reserve?.right ?? 0
    const bottom = node.reserve?.bottom ?? 0
    const ports = (list?: { id: string; at: number }[]) =>
      list?.length ? new Map(list.map((p) => [p.id, p.at])) : undefined
    return {
      node, f: flat ? node.w : node.h, s: flat ? node.h : node.w,
      rf: flat ? right : bottom, rs: flat ? bottom : right,
      in: ports(node.ports?.in), out: ports(node.ports?.out),
    }
  })

  // Parts that are not connected are laid out alone. Bands order the whole graph.
  const banded = nodes.some((n) => n.band !== undefined)
  const root = nodes.map((_, i) => i)
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])))
  if (banded) root.fill(0)
  else for (const e of edges) {
    const a = find(at.get(e.from)!)
    const b = find(at.get(e.to)!)
    if (a !== b) root[Math.max(a, b)] = Math.min(a, b)
  }
  const members = new Map<number, number[]>()
  nodes.forEach((_, i) => {
    const r = find(i)
    const m = members.get(r)
    if (m) m.push(i)
    else members.set(r, [i])
  })
  const partEdges = new Map<number, FlowEdge[]>()
  for (const e of edges) {
    const r = find(at.get(e.from)!)
    const list = partEdges.get(r)
    if (list) list.push(e)
    else partEdges.set(r, [e])
  }

  const connected = new Set<string>()
  if (previous) for (const route of Object.values(previous.routes)) {
    connected.add(route.from)
    connected.add(route.to)
  }
  const opts: PartOptions = {
    flat, nodeGap, previous, connected,
    layerGap: input.layerGap ?? 72, wireGap: input.wireGap ?? 5,
    mode: input.cable ?? 'auto', cap: input.maxPerLayer, expanded: new Set(input.expanded ?? []),
  }
  const parts = [...members].map(([r, list]) => layoutPart(list.map((i) => cards[i]), partEdges.get(r) ?? [], opts))
  packParts(parts)

  const toScreen = (p: { f: number; s: number }): FlowPoint => (flat ? { x: p.f, y: p.s } : { x: p.s, y: p.f })
  const rects: Record<string, FlowRect> = {}
  const routes: Record<string, FlowRoute> = {}
  const cables: FlowCable[] = []
  const box: Box = { f0: Infinity, s0: Infinity, f1: -Infinity, s1: -Infinity }
  for (const n of nodes) {
    const p = parts.find((q) => q.rects.has(n.id))!.rects.get(n.id)!
    rects[n.id] = { ...toScreen({ f: r2(p.f), s: r2(p.s) }), w: n.w, h: n.h }
  }
  for (const part of parts) {
    part.wires.forEach((w, i) => {
      const points = straighten(part.lines[i].map(toScreen))
      // Routes start along the flow: here with a first segment of no length.
      if (w.side !== undefined) points.unshift({ ...points[0] })
      routes[w.edge.id] = {
        id: w.edge.id, from: w.edge.from, to: w.edge.to, back: w.back,
        points, radii: [],
        ...(w.cable && { cable: w.cable.id }), ...(w.edge.state && { state: w.edge.state }),
      }
    })
    for (const c of part.cables) {
      cables.push({
        id: c.id, ...(c.name !== undefined && { name: c.name }), kind: c.kind, gap: c.gap,
        edges: c.wires.map((w) => part.wires[w].edge.id),
        expanded: opts.expanded.has(c.id), anchor: { x: 0, y: 0 },
      })
    }
    box.f0 = Math.min(box.f0, part.box.f0)
    box.s0 = Math.min(box.s0, part.box.s0)
    box.f1 = Math.max(box.f1, part.box.f1)
    box.s1 = Math.max(box.s1, part.box.s1)
  }
  setRadii(routes)
  markRibbons(routes, cables)
  // Wires that only share a card's face are not a ribbon.
  const real = cables.filter((c) => {
    const n = c.edges.filter((id) => routes[id].shared).length
    if (n < 2) for (const id of c.edges) { delete routes[id].cable; delete routes[id].shared }
    return n > 1
  })
  const a = toScreen({ f: box.f0, s: box.s0 })
  const b = toScreen({ f: box.f1, s: box.s1 })
  const bounds = nodes.length
    ? { x: r2(a.x), y: r2(a.y), w: r2(b.x - a.x), h: r2(b.y - a.y) }
    : { x: 0, y: 0, w: 0, h: 0 }
  const reserve = reserved(nodes, orientation)
  return { orientation, nodes: rects, ...(reserve && { reserve }), routes, cables: real, bounds }
}

const r2 = (v: number) => Math.round(v * 100) / 100

interface PartOptions {
  flat: boolean
  nodeGap: number
  layerGap: number
  wireGap: number
  mode: 'auto' | 'named' | 'off'
  cap?: number
  previous: FlowLayout | null
  connected: Set<string>
  expanded: Set<string>
}

function layoutPart(cards: Card[], edges: FlowEdge[], o: PartOptions): Part {
  const n = cards.length
  const at = new Map(cards.map((c, i) => [c.node.id, i]))
  const wires: Wire[] = edges.map((edge) => ({
    edge, from: at.get(edge.from)!, to: at.get(edge.to)!, back: false, cable: null, rank: 0, chain: [],
  }))

  // ── what is on screen ─────────────────────────────────────────────────────
  const old = cards.map((c) => {
    const r = o.previous?.nodes[c.node.id]
    return r && (o.flat ? { f: r.x, s: r.y, w: r.w } : { f: r.y, s: r.x, w: r.h })
  })
  const known = old.filter(Boolean).length
  // After a large change a fresh layout is better than one with patches.
  const keep = known > 0 && n - known <= Math.max(6, known * 0.6)
  const oldLayers: number[] = []
  const prevLayer: (number | undefined)[] = []
  if (keep) {
    const seq = old.map((r, i) => ({ r, i })).filter((e) => e.r).sort((a, b) => a.r!.f - b.r!.f)
    let end = -Infinity
    for (const { r, i } of seq) {
      if (r!.f > end) { oldLayers.push(r!.f); end = r!.f + r!.w * 0.6 }
      prevLayer[i] = oldLayers.length - 1
    }
  }

  // ── 1. layers ─────────────────────────────────────────────────────────────
  const { layer, back } = layerGraph(n, wires, {
    band: cards.some((c) => c.node.band !== undefined) ? cards.map((c) => c.node.band ?? 0) : undefined,
    cap: o.cap, previous: keep ? prevLayer : undefined,
  })
  wires.forEach((w, i) => { w.back = back[i] })
  const last = Math.max(0, ...layer)

  // ── 2. cables and lanes ───────────────────────────────────────────────────
  let cables = findCables(wires, o)
  // Row 0 and the last row only hold turns of backward wires.
  const rows: Item[][] = Array.from({ length: last + 3 }, () => [])
  const item = (kind: Item['kind'], l: number, node = -1): Item => {
    const it: Item = { layer: l, kind, node, wires: [], idx: 0, lo: 0, hi: 0, s: 0, up: [], down: [] }
    rows[l + 1].push(it)
    return it
  }
  // Where a wire ran in a layer before, to keep the order of what is on screen.
  const layerMid = new Map<number, number>()
  if (keep) cards.forEach((_, i) => { if (old[i]) layerMid.set(layer[i], old[i]!.f + Math.min(20, old[i]!.w / 2)) })
  const before = (w: Wire, l: number): number | undefined => {
    const r = o.previous?.routes[w.edge.id]
    const f = layerMid.get(l)
    if (!keep || !r || f === undefined || r.from !== w.edge.from || r.to !== w.edge.to) return undefined
    for (let i = 0; i + 1 < r.points.length; i++) {
      const [a, b] = [r.points[i], r.points[i + 1]].map((p) => (o.flat ? { f: p.x, s: p.y } : { f: p.y, s: p.x }))
      if (Math.abs(a.s - b.s) < 0.02 && Math.min(a.f, b.f) <= f && Math.max(a.f, b.f) >= f) return a.s
    }
    return undefined
  }

  const cardItem = cards.map((_, i) => i).map(() => null as unknown as Item)
  const lanes = new Map<string, Item>()
  const makeCard = (i: number) => {
    if (cardItem[i]) return
    const it = item('card', layer[i], i)
    it.hi = cards[i].s + cards[i].rs
    // A card can appear before its first edge. When it joins another layer,
    // it has no previous position among those siblings.
    if (keep && old[i] && (prevLayer[i] === layer[i] || o.connected.has(cards[i].node.id))) {
      it.prev = old[i]!.s + cards[i].s / 2
    }
    cardItem[i] = it
  }
  const lane = (w: number, kind: 'lane' | 'turn', l: number, tag = ''): Item => {
    const wire = wires[w]
    const key = `${wire.cable ? wire.cable.id : `#${wire.edge.id}`}@${l}${kind}${tag}`
    let it = lanes.get(key)
    if (!it) {
      it = item(kind, l)
      lanes.set(key, it)
      if (kind === 'lane') it.prev = before(wire, l)
    }
    it.wires.push(w)
    return it
  }
  const build = () => {
    rows.forEach((r) => { r.length = 0 })
    cardItem.fill(null as unknown as Item)
    lanes.clear()
    // Depth first from the sources: neighbours start near each other.
    const outOf: number[][] = cards.map(() => [])
    wires.forEach((w, i) => outOf[w.from].push(i))
    const hasIn = new Uint8Array(n)
    wires.forEach((w) => { if (!w.back) hasIn[w.to] = 1 })
    const walk = (start: number) => {
      const stack = [start]
      while (stack.length) {
        const i = stack.pop()!
        if (cardItem[i]) continue
        makeCard(i)
        for (const w of outOf[i]) chain(w)
        for (const w of outOf[i].slice().reverse()) stack.push(wires[w].to)
      }
    }
    const chain = (i: number) => {
      const w = wires[i]
      w.chain = []
      if (!w.back) {
        for (let l = layer[w.from] + 1; l < layer[w.to]; l++) w.chain.push(lane(i, 'lane', l))
      } else {
        w.chain.push(lane(i, 'turn', layer[w.from] + 1, `<${layer[w.from]}`))
        for (let l = layer[w.from]; l >= layer[w.to]; l--) w.chain.push(lane(i, 'lane', l))
        w.chain.push(lane(i, 'turn', layer[w.to] - 1, `>${layer[w.to]}`))
      }
    }
    for (let i = 0; i < n; i++) if (!hasIn[i]) walk(i)
    for (let i = 0; i < n; i++) walk(i)
    for (const w of wires) w.chain = [cardItem[w.from], ...w.chain, cardItem[w.to]]
  }
  build()
  link(rows, wires, () => 0, () => 0)

  // ── 3. order ──────────────────────────────────────────────────────────────
  if (rows.some((r) => r.length > 1)) orderRows(rows)
  // Single wires that stayed neighbours the whole way are a cable too.
  if (o.mode === 'auto') cables = cables.concat(corridorCables(rows, wires, lanes, o))
  for (const r of rows) r.forEach((it, i) => { it.idx = i })
  rankWires(cables, wires, cards)

  // ── 4. places ─────────────────────────────────────────────────────────────
  const outAt = new Array<number>(wires.length).fill(0)
  const inAt = new Array<number>(wires.length).fill(0)
  setPorts(cards, cardItem, wires, outAt, inAt)
  const sideAt = sidePorts(cards, cardItem, wires, outAt, o.flat)
  const laneAt = (it: Item, w: number) => {
    const wire = wires[w]
    if (it.wires.length < 2) return 0
    return (it.wires.indexOf(w) - (it.wires.length - 1) / 2) * wire.cable!.gap
  }
  for (const row of rows) for (const it of row) {
    if (it.kind !== 'lane') continue
    it.wires.sort((a, b) => wires[a].rank - wires[b].rank)
    const half = it.wires.length > 1 ? ((it.wires.length - 1) / 2) * wires[it.wires[0]].cable!.gap : 0
    it.lo = -half
    it.hi = half
  }
  const placed = rows.map((r) => r.filter((it) => it.kind !== 'turn'))
  for (const r of placed) r.forEach((it, i) => { it.idx = i })
  const pin = (it: Item, w: number, dir: 'in' | 'out') =>
    it.kind === 'card' ? (dir === 'out' ? outAt[w] : inAt[w]) : it.kind === 'lane' ? laneAt(it, w) : 0
  link(placed, wires, (it, w) => pin(it, w, 'out'), (it, w) => pin(it, w, 'in'))
  const gapOf = (a: Item, b: Item) => {
    if (a.kind === 'card' && b.kind === 'card') return o.nodeGap
    if (a.kind === 'card' || b.kind === 'card') return CARD_AIR
    const c = wires[a.wires[0]].cable
    return c && c === wires[b.wires[0]].cable ? c.gap : LANE_GAP
  }
  placeRows(placed, gapOf)
  straightenRows(placed, gapOf)
  if (keep) {
    // One change must not send a card across the screen.
    const shift = middle(cards.flatMap((_, i) => (old[i] ? [old[i]!.s - cardItem[i].s] : [])))
    let held = false
    cards.forEach((_, i) => {
      const was = old[i]
      if (!was || Math.abs(cardItem[i].s + shift - was.s) <= STEP) return
      cardItem[i].s = was.s - shift + Math.sign(cardItem[i].s + shift - was.s) * STEP
      held = true
    })
    if (held) {
      separateRows(placed, gapOf, (it) => (it.kind === 'card' ? 10 : 1))
      straightenRows(placed, gapOf, 30)
    }
  }

  // The cards stand as if these wires left from the middle; now they go to the side.
  for (const [w, s] of sideAt) outAt[w] = s

  // ── 5. tracks ─────────────────────────────────────────────────────────────
  const place = (it: Item, w: number, dir: 'in' | 'out') => it.s + pin(it, w, dir)
  const channels: { nets: Net[]; hops: [number, number][] }[] =
    Array.from({ length: last + 2 }, () => ({ nets: [], hops: [] }))
  wires.forEach((w, i) => {
    const stops = w.chain.filter((it) => it.kind !== 'turn')
    for (let h = 0; h + 1 < stops.length; h++) {
      const a = stops[h]
      const b = stops[h + 1]
      const sa = place(a, i, 'out')
      const sb = place(b, i, 'in')
      let c: number
      let sideA: 'L' | 'R' = 'L'
      let sideB: 'L' | 'R' = 'R'
      if (!w.back) c = a.layer
      else if (h === 0) { c = a.layer; sideB = 'L' }
      else if (h + 2 === stops.length) { c = b.layer - 1; sideA = 'R' }
      else { c = b.layer; sideA = 'R'; sideB = 'L' }
      const ch = channels[c + 1]
      ch.nets.push({
        wire: i, group: w.cable ? w.cable.id : `#${w.edge.id}`, gap: w.cable?.gap ?? TRACK_GAP,
        a: { side: sideA, s: sa }, b: { side: sideB, s: sb },
      })
      ch.hops.push([i, h])
    }
  })
  const runs = new Map<string, { c: number; runs: { f: number; from: number; to: number }[] }>()
  const widths = channels.map((ch, c) => {
    const { runs: rs, width } = routeChannel(ch.nets, TRACK_GAP)
    ch.hops.forEach(([w, h], i) => runs.set(`${w}:${h}`, { c, runs: rs[i] }))
    return ch.nets.length ? width : -1
  })
  const thick = Array.from({ length: last + 1 }, () => 0)
  cards.forEach((c, i) => { thick[layer[i]] = Math.max(thick[layer[i]], c.f + c.rf) })
  // Start of each layer, and of the first track in the gap before it.
  const layerF: number[] = []
  const trackF: number[] = []
  let f = 0
  for (let c = 0; c <= last + 1; c++) {
    const w = Math.max(0, widths[c])
    if (c === 0) { trackF.push(-TAIL - w); layerF.push(0); f = thick[0]; continue }
    if (c === last + 1) { trackF.push(f + LEAD); break }
    const gap = Math.max(o.layerGap, LEAD + w + TAIL)
    trackF.push(f + LEAD + (gap - LEAD - TAIL - w) / 2)
    f += gap
    layerF.push(f)
    f += thick[c]
  }

  const lines = wires.map((w, i) => {
    const pts = [{ f: layerF[layer[w.from]] + cards[w.from].f - (w.side ?? 0), s: place(w.chain[0], i, 'out') }]
    if (w.side !== undefined) pts.unshift({ f: pts[0].f, s: w.chain[0].s + cards[w.from].s })
    const hops = w.chain.filter((it) => it.kind !== 'turn').length - 1
    for (let h = 0; h < hops; h++) {
      const r = runs.get(`${i}:${h}`)!
      for (const run of r.runs) {
        const t = trackF[r.c] + run.f
        pts.push({ f: t, s: run.from }, { f: t, s: run.to })
      }
    }
    pts.push({ f: layerF[layer[w.to]], s: place(w.chain[w.chain.length - 1], i, 'in') })
    return pts
  })

  const rects = new Map(cards.map((c, i) => [c.node.id, { f: layerF[layer[i]], s: cardItem[i].s }]))
  // Stand where the known cards stood, as far as all of them together can.
  let df = 0
  let ds = 0
  if (known) {
    df = middle(cards.flatMap((_, i) => (old[i] ? [old[i]!.f - layerF[layer[i]]] : [])))
    ds = middle(cards.flatMap((_, i) => (old[i] ? [old[i]!.s - cardItem[i].s] : [])))
  }
  const box: Box = { f0: Infinity, s0: Infinity, f1: -Infinity, s1: -Infinity }
  const grow = (a: number, b: number, c: number, d: number) => {
    box.f0 = Math.min(box.f0, a); box.s0 = Math.min(box.s0, b)
    box.f1 = Math.max(box.f1, c); box.s1 = Math.max(box.s1, d)
  }
  for (const [id, r] of rects) {
    r.f += df; r.s += ds
    const c = cards[at.get(id)!]
    grow(r.f, r.s, r.f + c.f + c.rf, r.s + c.s + c.rs)
  }
  for (const line of lines) for (const p of line) { p.f += df; p.s += ds; grow(p.f, p.s, p.f, p.s) }
  return { rects, wires, lines, cables, box, known: known > 0 }
}

const middle = (v: number[]) => {
  v.sort((a, b) => a - b)
  return v[v.length >> 1] ?? 0
}

/** Fill `up` and `down` of all items from the wires' chains. */
function link(rows: Item[][], wires: Wire[], out: (it: Item, w: number) => number, into: (it: Item, w: number) => number) {
  const listed = new Set(rows.flat())
  for (const it of listed) { it.up = []; it.down = [] }
  wires.forEach((w, i) => {
    for (let k = 0; k + 1 < w.chain.length; k++) {
      let a = w.chain[k]
      let b = w.chain[k + 1]
      if (!listed.has(a) || !listed.has(b)) continue
      let pa = out(a, i)
      let pb = into(b, i)
      if (a.layer > b.layer) { [a, b] = [b, a]; [pa, pb] = [pb, pa] }
      const old = a.down.find((l) => l.item === b)
      if (old) {
        const back = b.up.find((l) => l.item === a)!
        old.w++; back.w++
        old.own += (pa - old.own) / old.w; old.other += (pb - old.other) / old.w
        back.own = old.other; back.other = old.own
      } else {
        a.down.push({ item: b, w: 1, own: pa, other: pb })
        b.up.push({ item: a, w: 1, own: pb, other: pa })
      }
    }
  })
}

// ── cables ──────────────────────────────────────────────────────────────────

function findCables(wires: Wire[], o: PartOptions): Cable[] {
  const cables: Cable[] = []
  if (o.mode === 'off') return cables
  const make = (id: string, kind: Cable['kind'], list: number[], name?: string) => {
    if (list.length < 2) return
    const c: Cable = { id, kind, name, wires: list, gap: o.expanded.has(id) ? o.wireGap * 2.4 : o.wireGap }
    for (const w of list) wires[w].cable = c
    cables.push(c)
  }
  const collect = (key: (w: Wire) => string | undefined) => {
    const groups = new Map<string, number[]>()
    wires.forEach((w, i) => {
      if (w.cable) return
      const k = key(w)
      if (k === undefined) return
      const g = groups.get(k)
      if (g) g.push(i)
      else groups.set(k, [i])
    })
    return groups
  }
  const way = (w: Wire) => (w.back ? '~' : '')
  for (const [k, list] of collect((w) => (w.edge.cable === undefined ? undefined : `${way(w)}${w.edge.cable}`))) {
    make(`name:${k}`, 'named', list, wires[list[0]].edge.cable)
  }
  if (o.mode === 'named') return cables
  // Every other wire joins the larger of its source's and its target's group.
  const free = (w: Wire) => w.edge.cable === undefined
  const groups: { id: string; kind: 'source' | 'target'; list: number[] }[] = []
  for (const kind of ['source', 'target'] as const) {
    for (const [k, list] of collect((w) => (free(w) ? `${way(w)}${kind === 'source' ? w.edge.from : w.edge.to}` : undefined))) {
      if (list.length > 1) groups.push({ id: `${kind}:${k}`, kind, list })
    }
  }
  while (groups.length) {
    let best = 0
    for (let i = 1; i < groups.length; i++) if (groups[i].list.length > groups[best].list.length) best = i
    const [g] = groups.splice(best, 1)
    if (g.list.length < 2) break
    make(g.id, g.kind, g.list)
    for (const other of groups) other.list = other.list.filter((w) => !wires[w].cable)
  }
  return cables
}

/** Join single wires whose lanes are neighbours in every layer that both pass. */
function corridorCables(rows: Item[][], wires: Wire[], lanes: Map<string, Item>, o: PartOptions): Cable[] {
  const root = wires.map((_, i) => i)
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])))
  const single = (it?: Item) => it && it.kind === 'lane' && it.wires.length === 1 && !wires[it.wires[0]].cable && wires[it.wires[0]].edge.cable === undefined
  const laneOf = (w: number) => wires[w].chain.filter((it) => it.kind === 'lane')
  for (const row of rows) {
    const line = row.filter((it) => it.kind !== 'turn')
    for (let i = 0; i + 1 < line.length; i++) {
      if (!single(line[i]) || !single(line[i + 1])) continue
      const a = line[i].wires[0]
      const b = line[i + 1].wires[0]
      if (find(a) === find(b) || wires[a].back !== wires[b].back) continue
      const by = new Map(laneOf(a).map((it) => [it.layer, it]))
      const together = laneOf(b).every((it) => {
        const other = by.get(it.layer)
        if (!other) return true
        const r = rows[it.layer + 1].filter((x) => x.kind !== 'turn')
        return Math.abs(r.indexOf(it) - r.indexOf(other)) === 1
      })
      if (together) root[find(b)] = find(a)
    }
  }
  const groups = new Map<number, number[]>()
  wires.forEach((_, i) => {
    const r = find(i)
    const g = groups.get(r)
    if (g) g.push(i)
    else groups.set(r, [i])
  })
  const found: Cable[] = []
  for (const list of groups.values()) {
    if (list.length < 2) continue
    const id = `path:${list.map((w) => wires[w].edge.id).sort()[0]}`
    const c: Cable = { id, kind: 'path', wires: list, gap: o.expanded.has(id) ? o.wireGap * 2.4 : o.wireGap }
    for (const w of list) wires[w].cable = c
    found.push(c)
    // Neighbouring lanes of one layer become one lane.
    for (const row of rows) {
      for (let i = 0; i + 1 < row.length; i++) {
        const a = row[i]
        const b = row[i + 1]
        if (a.kind !== 'lane' || b.kind !== 'lane' || wires[a.wires[0]].cable !== c || wires[b.wires[0]].cable !== c) continue
        a.wires.push(...b.wires)
        for (const w of b.wires) wires[w].chain = wires[w].chain.map((it) => (it === b ? a : it))
        for (const [k, it] of lanes) if (it === b) lanes.delete(k)
        row.splice(i + 1, 1)
        i--
      }
    }
  }
  return found
}

/** Give the wires of each cable one order from end to end. */
function rankWires(cables: Cable[], wires: Wire[], cards: Card[]) {
  for (const c of cables) {
    const list = c.wires
    const info = new Map(list.map((w) => {
      const chain = wires[w].chain.filter((it) => it.kind !== 'turn')
      const by = new Map<number, Item>()
      // For a backward wire the lane in the card's own layer is what counts.
      for (const it of chain) if (it.kind === 'lane' || !by.has(it.layer)) by.set(it.layer, it)
      return [w, { a: chain[0], b: chain[chain.length - 1], by }] as const
    }))
    const compare = (x: number, y: number): number => {
      const p = info.get(x)!
      const q = info.get(y)!
      const back = wires[x].back
      const end = (side: 'a' | 'b'): number => {
        const ep = p[side]
        const eq = q[side]
        if (ep === eq) {
          const port = side === 'a' ? cards[ep.node].out : cards[ep.node].in
          const name = side === 'a' ? 'fromPort' as const : 'toPort' as const
          const d = (port?.get(wires[x].edge[name] ?? '') ?? 0) - (port?.get(wires[y].edge[name] ?? '') ?? 0)
          return back ? -d : d
        }
        if (ep.layer === eq.layer) {
          if (!back) return ep.idx - eq.idx
          // Both turn here: from one side the turns stand inside each other.
          const lane = p.by.get(ep.layer)!
          const sameSide = (ep.idx < lane.idx) === (eq.idx < lane.idx)
          return sameSide ? eq.idx - ep.idx : ep.idx - eq.idx
        }
        // One wire ends here, the other goes on.
        const first = side === 'a' ? (back ? ep.layer < eq.layer : ep.layer > eq.layer) : (back ? ep.layer > eq.layer : ep.layer < eq.layer)
        if (first) { const o = q.by.get(ep.layer); return o ? ep.idx - o.idx : 0 }
        const o = p.by.get(eq.layer)
        return o ? o.idx - eq.idx : 0
      }
      return end('b') || end('a')
    }
    const wins = new Map(list.map((w) => [w, 0]))
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const d = Math.sign(compare(list[i], list[j])) || -1
      wins.set(list[i], wins.get(list[i])! + d)
      wins.set(list[j], wins.get(list[j])! - d)
    }
    list.sort((a, b) => wins.get(a)! - wins.get(b)! || a - b)
    list.forEach((w, i) => { wires[w].rank = i })
  }
}

/** Order the wires on each face by where they go, and give each its own place. */
function setPorts(cards: Card[], items: Item[], wires: Wire[], outAt: number[], inAt: number[]) {
  const outs: number[][] = cards.map(() => [])
  const ins: number[][] = cards.map(() => [])
  wires.forEach((w, i) => { outs[w.from].push(i); ins[w.to].push(i) })
  cards.forEach((card, c) => {
    for (const dir of ['out', 'in'] as const) {
      const list = (dir === 'out' ? outs : ins)[c]
      if (!list.length) continue
      const fixed = card[dir]
      const at = dir === 'out' ? outAt : inAt
      const key = new Map<number, number[]>(list.map((w): [number, number[]] => {
        const wire = wires[w]
        const chain = wire.chain.filter((it) => it.kind !== 'turn')
        const other = dir === 'out' ? chain[1] : chain[chain.length - 2]
        if (!wire.back) {
          let far = 0
          if (other.kind === 'card') {
            const port = dir === 'out' ? cards[other.node].in : cards[other.node].out
            far = port?.get((dir === 'out' ? wire.edge.toPort : wire.edge.fromPort) ?? '') ?? 0
          }
          return [w, [1, other.idx, wire.cable && other.kind === 'lane' ? wire.rank : far, wire.rank, w]]
        }
        return [w, [other.idx < items[c].idx ? 0 : 2, -other.idx, -wire.rank, 0, w]]
      }))
      const sorted = list.slice().sort((a, b) => {
        const x = key.get(a)!
        const y = key.get(b)!
        for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]
        return 0
      })
      const spread = (group: number[], centre: number, room: number) => {
        const steps = group.map((w, i) => {
          if (!i) return 0
          const a = wires[group[i - 1]].cable
          return a && a === wires[w].cable ? a.gap : PORT_GAP
        })
        // On a full face the groups come closer first. Wires of one cable keep the distance that they have in
        // their lane, so their corners have one centre.
        const inside = (i: number) => i > 0 && !!wires[group[i]].cable && wires[group[i]].cable === wires[group[i - 1]].cable
        const kept = steps.reduce((sum, v, i) => sum + (inside(i) ? v : 0), 0)
        const between = steps.reduce((sum, v) => sum + v, 0) - kept
        const closer = between ? Math.max(0.5, Math.min(1, (room - kept) / between)) : 1
        steps.forEach((v, i) => { if (!inside(i)) steps[i] = v * closer })
        const total = kept + between * closer
        const k = total > room ? room / total : 1
        let s = centre - (total * k) / 2
        group.forEach((w, i) => { s += steps[i] * k; at[w] = s })
      }
      if (!fixed) { spread(sorted, card.s / 2, card.s - 16); continue }
      const groups = new Map<number, number[]>()
      for (const w of sorted) {
        const name = dir === 'out' ? wires[w].edge.fromPort : wires[w].edge.toPort
        const p = fixed.get(name ?? '') ?? fixed.values().next().value!
        const g = groups.get(p)
        if (g) g.push(w)
        else groups.set(p, [w])
      }
      const places = [...new Set(fixed.values())].sort((a, b) => a - b)
      for (const [p, g] of groups) {
        const i = places.indexOf(p)
        const near = Math.min(places[i + 1] - p || Infinity, p - places[i - 1] || Infinity)
        // Close ports leave no room. A negative room would divide by zero for a single wire.
        spread(g, p, Math.max(0, Math.min(2 * (Math.min(p, card.s - p) - 6), near - 6)))
      }
    }
  })
}

/**
 * In a vertical layout the space reserved under a card is in the way of its own
 * wires. They leave from the card's side then, and run down beside that space.
 */
function sidePorts(cards: Card[], items: Item[], wires: Wire[], outAt: number[], flat: boolean): Map<number, number> {
  const at = new Map<number, number>()
  if (flat) return at
  cards.forEach((card, c) => {
    // With a reserve on the right as well, the space belongs to what stands there.
    if (!card.rf || card.rs) return
    const list = wires.flatMap((w, i) => (w.from === c ? [i] : [])).sort((a, b) => outAt[a] - outAt[b])
    let off = 0
    list.forEach((w, i) => {
      const cable = wires[w].cable
      if (i) off += cable && cable === wires[list[i - 1]].cable ? cable.gap : PORT_GAP
      at.set(w, card.s + SIDE_AIR + off)
    })
    // The outer wire leaves higher, so the wires stand inside each other.
    const k = Math.min(1, Math.max(0, card.f - 2 * SIDE_AIR) / (off || 1))
    for (const w of list) wires[w].side = Math.min(SIDE_AIR, card.f / 2) + (at.get(w)! - card.s - SIDE_AIR) * k
    if (list.length) items[c].hi = card.s + SIDE_AIR + off
  })
  return at
}

// ── parts ───────────────────────────────────────────────────────────────────

function packParts(parts: Part[]) {
  const move = (p: Part, df: number, ds: number) => {
    for (const r of p.rects.values()) { r.f += df; r.s += ds }
    for (const l of p.lines) for (const q of l) { q.f += df; q.s += ds }
    p.box.f0 += df; p.box.f1 += df; p.box.s0 += ds; p.box.s1 += ds
  }
  const settled: Part[] = []
  // Parts on screen stay; one that grew into another moves aside.
  for (const p of parts) {
    if (!p.known) continue
    for (let guard = 0; guard < settled.length + 1; guard++) {
      const hit = settled.find((q) =>
        p.box.f0 < q.box.f1 + PART_GAP / 2 && q.box.f0 < p.box.f1 + PART_GAP / 2 &&
        p.box.s0 < q.box.s1 + PART_GAP / 2 && q.box.s0 < p.box.s1 + PART_GAP / 2)
      if (!hit) break
      move(p, 0, hit.box.s1 + PART_GAP - p.box.s0)
    }
    settled.push(p)
  }
  const fresh = parts.filter((p) => !p.known)
  if (!fresh.length) return
  const f0 = settled.length ? Math.min(...settled.map((p) => p.box.f0)) : 0
  let s = settled.length ? Math.max(...settled.map((p) => p.box.s1)) + PART_GAP : 0
  let area = 0
  let widest = 0
  for (const p of [...settled, ...fresh]) {
    widest = Math.max(widest, p.box.f1 - p.box.f0)
    area += (p.box.f1 - p.box.f0 + PART_GAP) * (p.box.s1 - p.box.s0 + PART_GAP)
  }
  const limit = Math.max(widest, Math.sqrt(area * 1.6))
  let f = f0
  let tall = 0
  // Largest first; equal ones as declared.
  fresh.sort((a, b) => b.rects.size - a.rects.size)
  for (const p of fresh) {
    const w = p.box.f1 - p.box.f0
    if (f > f0 && f + w > f0 + limit) { s += tall + PART_GAP; f = f0; tall = 0 }
    move(p, f - p.box.f0, s - p.box.s0)
    f += w + PART_GAP
    tall = Math.max(tall, p.box.s1 - p.box.s0)
  }
}
