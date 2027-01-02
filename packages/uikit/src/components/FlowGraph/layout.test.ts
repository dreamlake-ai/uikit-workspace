import { describe, expect, it, vi } from 'vitest'
import { bendOf, bendRoutes, moveCards, routeCards } from './detour'
import { attachRoutes, flowPath, mixLayouts, setRadii } from './geometry'
import { randomGraph, REAL_GRAPHS, seeded, type TestGraph } from './graphs.testkit'
import { layoutFlow } from './layout'
import { trailOf } from './Packets'
import { measureFlow, type FlowMetrics } from './metrics'
import { stackedGraph } from './stacked.testkit'
import type { FlowLayout, FlowNode } from './types'

// Hundreds of layouts in one test; a busy machine needs more than five seconds.
vi.setConfig({ testTimeout: 60_000 })

const GRAPHS: TestGraph[] = [...Array.from({ length: 200 }, (_, i) => randomGraph(i)), ...REAL_GRAPHS]
const measure = (l: FlowLayout) => measureFlow(Object.values(l.routes).map((r) => r.points), Object.values(l.nodes))
const clean = (m: FlowMetrics) => ({ throughCards: m.throughCards, overlaps: m.overlaps, cardOverlaps: m.cardOverlaps })
const CLEAN = { throughCards: 0, overlaps: 0, cardOverlaps: 0 }
const card = (id: string): FlowNode => ({ id, w: 156, h: 72 })

/** Ends on the cards' faces, and only horizontal and vertical segments. */
function attached(l: FlowLayout) {
  const flat = l.orientation === 'horizontal'
  for (const r of Object.values(l.routes)) {
    const a = l.nodes[r.from]
    const b = l.nodes[r.to]
    const p = r.points[0]
    const q = r.points[r.points.length - 1]
    if (flat) {
      expect(p.x).toBeCloseTo(a.x + a.w, 1)
      expect(q.x).toBeCloseTo(b.x, 1)
      expect(p.y > a.y && p.y < a.y + a.h && q.y > b.y && q.y < b.y + b.h).toBe(true)
    } else {
      // With space reserved under a card, its wires leave from the side.
      if (Math.abs(p.x - a.x - a.w) < 0.05) expect(p.y > a.y && p.y < a.y + a.h).toBe(true)
      else {
        expect(p.y).toBeCloseTo(a.y + a.h, 1)
        expect(p.x > a.x && p.x < a.x + a.w).toBe(true)
      }
      expect(q.y).toBeCloseTo(b.y, 1)
      expect(q.x > b.x && q.x < b.x + b.w).toBe(true)
    }
    for (let i = 1; i < r.points.length; i++) {
      const d = Math.min(Math.abs(r.points[i].x - r.points[i - 1].x), Math.abs(r.points[i].y - r.points[i - 1].y))
      expect(d).toBeLessThan(0.03)
    }
    expect(r.radii.length).toBe(r.points.length - 2)
  }
}

describe('layoutFlow on 205 graphs', () => {
  for (const orientation of ['horizontal', 'vertical'] as const) {
    for (const cable of ['auto', 'off'] as const) {
      it(`keeps wires off cards and off each other (${orientation}, cable ${cable})`, () => {
        for (const g of GRAPHS) {
          const l = layoutFlow({ ...g, orientation, cable })
          expect(Object.keys(l.routes).length).toBe(g.edges.length)
          expect({ name: g.name, ...clean(measure(l)) }).toEqual({ name: g.name, ...CLEAN })
          attached(l)
        }
      })
    }
  }

  it('crosses less than the stacked layout did', () => {
    const now = { crossings: 0, bends: 0, length: 0 }
    const old = { ...now, throughCards: 0, overlaps: 0 }
    let worse = 0
    for (const g of GRAPHS) {
      const a = measure(layoutFlow(g))
      const s = stackedGraph(g)
      const b = measureFlow(s.lines, Object.values(s.rects))
      now.crossings += a.crossings; now.bends += a.bends; now.length += a.length
      old.crossings += b.crossings; old.bends += b.bends; old.length += b.length
      old.throughCards += b.throughCards; old.overlaps += b.overlaps
      if (a.crossings > b.crossings) worse++
    }
    console.info('stacked', old, '\nflow   ', now, `\nmore crossings in ${worse} of ${GRAPHS.length} graphs`)
    expect(now.crossings).toBeLessThan(old.crossings / 2)
    expect(now.bends).toBeLessThan(old.bends)
    // The old count leaves out wires that lie on top of each other.
    expect(worse).toBeLessThan(GRAPHS.length * 0.08)
  })

  it('lays out 120 cards and 250 edges in under 50 ms', () => {
    const rnd = seeded(9)
    const nodes = Array.from({ length: 120 }, (_, i) => card(`n${i}`))
    const edges = Array.from({ length: 250 }, (_, i) => {
      const a = Math.floor(rnd() * 119)
      return { id: `e${i}`, from: `n${a}`, to: `n${Math.min(119, a + 1 + Math.floor(rnd() * 12))}` }
    })
    const times = Array.from({ length: 9 }, () => {
      const t = performance.now()
      layoutFlow({ nodes, edges })
      return performance.now() - t
    }).sort((a, b) => a - b)
    console.info(`120 cards, 250 edges: ${times[4].toFixed(1)} ms`)
    expect(times[4]).toBeLessThan(50)
  })

  it('gives the same picture for the same input', () => {
    for (const g of GRAPHS.slice(0, 20)) expect(layoutFlow(g)).toEqual(layoutFlow(g))
  })
})

describe('a growing graph', () => {
  it('keeps six agents and their outputs in input order as they join a planner and composer', () => {
    const agents = Array.from({ length: 6 }, (_, i) => `Object ${i + 1}`)
    const outputs = agents.map((id) => `${id} image`)
    const nodes = ['planner', ...agents, ...outputs, 'composer'].map(card)
    const edges = agents.flatMap((id, i) => [
      { id: `spawn ${id}`, from: 'planner', to: id },
      { id: `make ${id}`, from: id, to: outputs[i] },
      { id: `use ${id}`, from: outputs[i], to: 'composer' },
    ])
    const fresh = layoutFlow({ nodes, edges })
    const order = (l: FlowLayout, ids: string[]) =>
      ids.filter((id) => l.nodes[id]).sort((a, b) => l.nodes[a].y - l.nodes[b].y)
    for (const separate of [false, true]) {
      let previous: FlowLayout | null = null
      for (let k = 1; k <= nodes.length; k++) {
        const prefix = nodes.slice(0, k)
        if (separate) {
          // The card can arrive one event before the edge that gives it a column.
          const known = edges.filter((e) => e.to !== prefix[k - 1].id)
          previous = layoutFlow({ nodes: prefix, edges: known, previous })
        }
        const grown: FlowLayout = layoutFlow({ nodes: prefix, edges, previous })
        for (const column of [agents, outputs]) {
          const visible = column.filter((id) => grown.nodes[id])
          expect(order(grown, column)).toEqual(visible)
          expect(order(grown, column)).toEqual(order(fresh, visible))
        }
        previous = grown
      }
    }
  })

  it('keeps the order and moves the cards on screen little', () => {
    const mean: number[] = []
    let crossings = 0
    let turned = 0
    for (const g of [...GRAPHS.slice(0, 40), ...REAL_GRAPHS]) {
      let prev: FlowLayout | null = null
      for (let k = Math.floor(g.nodes.length * 0.6); k <= g.nodes.length; k++) {
        const nodes = g.nodes.slice(0, k)
        const ids = new Set(nodes.map((n) => n.id))
        const l = layoutFlow({ nodes, edges: g.edges.filter((e) => ids.has(e.from) && ids.has(e.to)), previous: prev })
        const metrics = measure(l)
        crossings += metrics.crossings
        expect(clean(metrics)).toEqual(CLEAN)
        if (prev) {
          const old = Object.entries(prev.nodes)
          mean.push(old.reduce((s, [id, r]) => s + Math.hypot(l.nodes[id].x - r.x, l.nodes[id].y - r.y), 0) / old.length)
          for (const [i, a] of old) for (const [j, b] of old) {
            if (i < j && a.x === b.x && l.nodes[i].x === l.nodes[j].x && (a.y - b.y) * (l.nodes[i].y - l.nodes[j].y) < 0) turned++
          }
        }
        prev = l
      }
    }
    // Total across these growing graphs before breaking insertion ties by input order.
    expect(crossings).toBeLessThanOrEqual(32345)
    mean.sort((a, b) => a - b)
    console.info(`mean move per new card: median ${mean[mean.length >> 1].toFixed(0)} px, 90 % under ${mean[Math.floor(mean.length * 0.9)].toFixed(0)} px`)
    expect(mean[mean.length >> 1]).toBeLessThan(20)
    expect(mean[Math.floor(mean.length * 0.9)]).toBeLessThan(80)
    expect(turned / mean.length).toBeLessThan(0.02)
  })

  it('does not move at all when nothing changed', () => {
    for (const g of [...GRAPHS.slice(0, 30), ...REAL_GRAPHS]) {
      const a = layoutFlow(g)
      const b = layoutFlow({ ...g, previous: a })
      for (const id of Object.keys(a.nodes)) {
        expect(Math.hypot(a.nodes[id].x - b.nodes[id].x, a.nodes[id].y - b.nodes[id].y)).toBeLessThan(1)
      }
    }
  })

  it('holds every wire on its cards in each frame between two layouts', () => {
    for (const g of REAL_GRAPHS) {
      const half = g.nodes.slice(0, g.nodes.length - 3)
      const ids = new Set(half.map((n) => n.id))
      const a = layoutFlow({ nodes: half, edges: g.edges.filter((e) => ids.has(e.from) && ids.has(e.to)) })
      const b = layoutFlow({ ...g, previous: a })
      for (const t of [0, 0.2, 0.5, 0.9]) attached(mixLayouts(a, b, t))
      expect(mixLayouts(a, b, 1)).toBe(b)
      const pushed = Object.fromEntries(Object.entries(b.nodes).map(([id, r], i) => [id, { ...r, x: r.x + i, y: r.y - 2 * i }]))
      attached(attachRoutes(b, pushed))
    }
  })
})

describe('cables', () => {
  const fan = {
    nodes: ['a', 'b', 'c', 'd', 'e', 'f', 'z'].map(card),
    edges: ['b', 'c', 'd', 'e', 'f'].flatMap((x) => [{ id: `a${x}`, from: 'a', to: x }, { id: `${x}z`, from: x, to: 'z', cable: 'out' }]),
  }
  it('groups by name, by shared card, or not at all', () => {
    const auto = layoutFlow(fan)
    expect(auto.cables.map((c) => [c.kind, c.edges.length]).sort()).toEqual([['named', 5], ['source', 5]])
    const named = layoutFlow({ ...fan, cable: 'named' })
    expect(named.cables.map((c) => c.name)).toEqual(['out'])
    expect(layoutFlow({ ...fan, cable: 'off' }).cables).toEqual([])
  })

  it('keeps the wire order inside a ribbon', () => {
    let cables = 0
    let twisted = 0
    for (const g of GRAPHS) {
      const l = layoutFlow(g)
      for (const c of l.cables) {
        cables++
        if (!measureFlow(c.edges.map((id) => l.routes[id].points), []).crossings) continue
        twisted++
        expect(g.name).toMatch(/^random/)
      }
    }
    console.info(`${twisted} of ${cables} cables cross themselves`)
    // In a very dense gap a wire of another cable can force one wire out of its order.
    expect(twisted / cables).toBeLessThan(0.01)
  })

  it('turns a ribbon around one centre', () => {
    const l = layoutFlow({
      nodes: [card('s'), card('t'), ...['p', 'q', 'r', 'u'].map(card)],
      edges: [
        ...['1', '2', '3'].map((i) => ({ id: i, from: 's', to: 't' })),
        { id: 'x', from: 's', to: 'p' }, { id: 'y', from: 'p', to: 'q' }, { id: 'w', from: 'q', to: 't' }, { id: 'v', from: 'p', to: 'u' },
      ],
    })
    const c = l.cables.find((k) => k.edges.includes('1'))!
    const routes = ['1', '2', '3'].map((id) => l.routes[id]).filter((r) => r.radii.length)
    expect(c.edges).toEqual(expect.arrayContaining(['1', '2', '3']))
    for (const r of routes) {
      const p = r.points[1]
      const dy = Math.sign(r.points[2].y - p.y)
      expect(Math.abs((p.x - r.radii[0]) - (routes[0].points[1].x - routes[0].radii[0]))).toBeLessThan(0.6)
      expect(Math.abs((p.y + dy * r.radii[0]) - (routes[0].points[1].y + dy * routes[0].radii[0]))).toBeLessThan(0.6)
    }
  })

  it('gives two wires that turn side by side one centre, also when they are in no cable', () => {
    const line = (id: string, by: number) => ({ id, from: 'a', to: 'b', radii: [], back: false, points: [{ x: 0, y: by }, { x: 100 - by, y: by }, { x: 100 - by, y: 200 }] })
    const routes = { in: line('in', 12), out: line('out', 0), far: line('far', -40) }
    setRadii(routes)
    expect([routes.in, routes.out, routes.far].map((r) => r.radii)).toEqual([[8], [20], [8]])
  })

  it('widens an expanded cable', () => {
    const id = layoutFlow(fan).cables.find((c) => c.kind === 'source')!.id
    const wide = layoutFlow({ ...fan, expanded: [id] }).cables.find((c) => c.id === id)!
    expect(wide.expanded).toBe(true)
    expect(wide.gap).toBe(12)
  })
})

describe('special input', () => {
  it('takes empty, single, self-linked, doubled and broken graphs', () => {
    expect(layoutFlow({ nodes: [], edges: [] }).bounds).toEqual({ x: 0, y: 0, w: 0, h: 0 })
    const l = layoutFlow({
      nodes: [card('a'), card('b'), card('a')],
      edges: [
        { id: '1', from: 'a', to: 'b' }, { id: '2', from: 'a', to: 'b' }, { id: '3', from: 'b', to: 'a' },
        { id: '4', from: 'a', to: 'a' }, { id: '5', from: 'a', to: 'nowhere' },
      ],
    })
    expect(Object.keys(l.routes)).toEqual(['1', '2', '3', '4'])
    expect(l.routes['3'].back && l.routes['4'].back).toBe(true)
    expect(clean(measure(l))).toEqual(CLEAN)
  })

  it('keeps the space under a card free', () => {
    const g = REAL_GRAPHS[0]
    const nodes = g.nodes.map((n) => ({ ...n, reserve: { bottom: 60 } }))
    const l = layoutFlow({ nodes, edges: g.edges })
    const tall = Object.values(l.nodes).map((r) => ({ ...r, h: r.h + 60 }))
    expect(clean(measureFlow(Object.values(l.routes).map((r) => r.points), tall))).toEqual(CLEAN)
  })

  it('lines a straight row up by its cards, whatever stands below them', () => {
    const row = (below: number[], heights = [120, 201, 150]) => ({
      nodes: ['picture', 'one', 'two'].map((id, i) => ({ id, w: i ? 288 : 168, h: heights[i], ...(below[i] && { reserve: { bottom: below[i] } }) })),
      edges: [{ id: 'a', from: 'picture', to: 'one' }, { id: 'b', from: 'one', to: 'two' }],
    })
    const check = (l: FlowLayout) => {
      const mid = Object.values(l.nodes).map((r) => r.y + r.h / 2)
      for (const m of mid) expect(m).toBeCloseTo(mid[0], 1)
      for (const r of Object.values(l.routes)) for (const p of r.points) expect(p.y).toBeCloseTo(mid[0], 1)
    }
    const first = layoutFlow(row([26, 0, 0]))
    check(first)
    check(layoutFlow(row([26, 74, 44])))
    // Also when the text below, or a card, grows later.
    const grown = layoutFlow({ ...row([26, 110, 44]), previous: first })
    check(grown)
    check(layoutFlow({ ...row([26, 110, 44], [120, 260, 150]), previous: grown }))
  })

  it('keeps the space under a card free after a person moved cards', () => {
    let through = 0
    for (const g of GRAPHS.slice(0, 40)) {
      const nodes = g.nodes.map((n) => ({ ...n, reserve: { bottom: 60 } }))
      const l = layoutFlow({ nodes, edges: g.edges })
      const id = nodes[nodes.length >> 1].id
      const at = { ...l.nodes[id], x: l.nodes[id].x + 40, y: l.nodes[id].y + 30 }
      const free = Object.entries(l.nodes).every(([o, q]) => o === id ||
        at.x > q.x + q.w + 40 || q.x > at.x + at.w + 40 || at.y > q.y + q.h + 100 || q.y > at.y + at.h + 100)
      if (!free) continue
      through++
      const moved = moveCards(l, { [id]: at })
      const tall = Object.values(moved.nodes).map((r) => ({ ...r, h: r.h + 60 }))
      expect(measureFlow(Object.values(moved.routes).map((r) => r.points), tall).throughCards).toBe(0)
      attached(moved)
    }
    expect(through).toBeGreaterThan(5)
  })

  it('leads wires past the space under a card in a vertical layout', () => {
    for (const g of [...REAL_GRAPHS, ...GRAPHS.slice(0, 40)]) {
      const nodes = g.nodes.map((n, i) => ({ ...n, reserve: i % 3 ? { bottom: 90 } : undefined }))
      const l = layoutFlow({ nodes, edges: g.edges, orientation: 'vertical' })
      const tall = nodes.map((n) => ({ ...l.nodes[n.id], h: n.h + (n.reserve?.bottom ?? 0) }))
      expect(clean(measureFlow(Object.values(l.routes).map((r) => r.points), tall))).toEqual(CLEAN)
      attached(l)
      // The same after a card was moved, and in between.
      const id = nodes[1].id
      const moved = moveCards(l, { [id]: { x: l.nodes[id].x + 7, y: l.nodes[id].y + 5 } })
      attached(moved)
      attached(mixLayouts(l, moved, 0.4))
    }
  })

  it('places cards whose fixed ports are close together or at a corner', () => {
    const ids = Array.from({ length: 10 }, (_, i) => `n${i}`)
    // Ten ports on a card 52 px high: 5 px apart, the first 3 px from the corner.
    const from: FlowNode = { id: 'from', w: 136, h: 52, ports: { out: ids.map((id, i) => ({ id, at: 3 + 5 * i })) } }
    const nodes = [from, ...ids.map((id): FlowNode => ({ id, w: 136, h: 52 }))]
    const edges = ids.map((id) => ({ id: `e-${id}`, from: 'from', to: id, fromPort: id }))
    for (const orientation of ['horizontal', 'vertical'] as const) {
      const l = layoutFlow({ nodes, edges, orientation })
      for (const n of Object.values(l.nodes)) expect(Number.isFinite(n.x) && Number.isFinite(n.y)).toBe(true)
      expect(measure(l).cardOverlaps).toBe(0)
      for (const r of Object.values(l.routes)) expect(flowPath(r)).not.toContain('NaN')
    }
  })

  it('stands lower bands before higher ones and holds fixed ports', () => {
    const nodes = ['a', 'b', 'c'].map((id, i) => ({ ...card(id), band: 2 - i, ports: { out: [{ id: 'yes', at: 20 }, { id: 'no', at: 52 }] } }))
    const l = layoutFlow({ nodes, edges: [{ id: 'e', from: 'c', to: 'a', fromPort: 'no' }] })
    expect(l.nodes.c.x < l.nodes.b.x && l.nodes.b.x < l.nodes.a.x).toBe(true)
    expect(l.routes.e.points[0].y - l.nodes.c.y).toBe(52)
  })
})

describe('cards that a person moved', () => {
  it('routes around all cards again', () => {
    let drops = 0
    GRAPHS.slice(0, 50).forEach((g, i) => {
      const l = layoutFlow(g)
      const rnd = seeded(i)
      for (let k = 0; k < 3; k++) {
        const id = g.nodes[Math.floor(rnd() * g.nodes.length)].id
        const r = { ...l.nodes[id], x: l.nodes[id].x + (rnd() - 0.5) * 700, y: l.nodes[id].y + (rnd() - 0.5) * 500 }
        const free = Object.entries(l.nodes).every(([o, q]) => o === id ||
          q.x > r.x + r.w + 30 || r.x > q.x + q.w + 30 || q.y > r.y + r.h + 30 || r.y > q.y + q.h + 30)
        if (!free) continue
        drops++
        const m = moveCards(l, { [id]: r })
        expect(clean(measure(m))).toEqual(CLEAN)
        attached(m)
      }
    })
    expect(drops).toBeGreaterThan(50)
  })

  it('routes cards placed by a host', () => {
    for (const g of REAL_GRAPHS) {
      const l = routeCards(layoutFlow(g).nodes, g.edges)
      attached(l)
      expect(measure(l).throughCards).toBe(0)
    }
  })

  it('moves one jog and stops it before a card', () => {
    const l = layoutFlow(REAL_GRAPHS[0])
    const at = bendOf(l, 'ingest-shard_a')!
    expect(at).toBeGreaterThan(0)
    const b = bendRoutes(l, { 'ingest-shard_a': at + 0.2 })
    expect(bendOf(b, 'ingest-shard_a')).toBeCloseTo(at + 0.2, 1)
    for (const id of Object.keys(l.routes)) for (const f of [0.05, 0.95]) {
      expect(measure(bendRoutes(l, { [id]: f })).throughCards).toBe(0)
    }
  })
})

it('writes SVG paths without broken numbers', () => {
  for (const g of REAL_GRAPHS) for (const r of Object.values(layoutFlow(g).routes)) {
    expect(flowPath(r)).toMatch(/^M [-\d. LC]+$/)
    for (const [a, b] of r.shared ?? []) expect(flowPath(r, a, b)).not.toContain('NaN')
  }
})

it('gives the corners of a cable one centre, also at a card with many other wires', () => {
  // Six wires into one card, and two that pass the whole graph to the same card.
  const n = 6
  const out = layoutFlow({
    nodes: ['a', 'b', 'end', ...Array.from({ length: n }, (_, i) => `m${i}`)].map((id) => ({ id, w: 136, h: 52 })),
    edges: [
      ...Array.from({ length: n }, (_, i) => [{ id: `in${i}`, from: 'a', to: `m${i}` }, { id: `out${i}`, from: `m${i}`, to: 'end' }]).flat(),
      { id: 'a end', from: 'a', to: 'end' }, { id: 'a b', from: 'a', to: 'b' }, { id: 'b end', from: 'b', to: 'end' },
    ],
    wireGap: 4,
  })
  for (const cable of out.cables) {
    const ends = cable.edges.map((id) => out.routes[id]).filter((r) => r.to === 'end').map((r) => r.points[r.points.length - 1].y).sort((a, b) => a - b)
    for (let i = 1; i < ends.length; i++) if (ends[i] - ends[i - 1] < 8) expect(ends[i] - ends[i - 1]).toBeCloseTo(4)
  }
})

describe('a jog', () => {
  const wire = (h: number, r = 8) => ({ points: [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: h }, { x: 120, y: h }], radii: [Math.min(r, h / 2), Math.min(r, h / 2)] })
  const numbers = (d: string) => d.match(/-?[\d.]+/g)!.map(Number)

  it('is two square corners from a clear offset on, and leans below it', () => {
    const upright = (h: number) => bendsOf(flowPath(wire(h))).some((b) => Math.abs(b.turn - 90) < 0.5)
    expect(upright(40)).toBe(true)
    expect(upright(30)).toBe(false)
    expect(flowPath(wire(4))).toContain('C')
  })

  it('changes its shape without a step', () => {
    let old: number[] | undefined
    for (let h = 1; h < 40; h += 0.25) {
      const now = numbers(flowPath(wire(h)))
      if (old) for (let i = 0; i < now.length; i++) expect(Math.abs(now[i] - old[i])).toBeLessThan(1.5)
      old = now
    }
  })

  it('keeps what runs along the wire on its curve', () => {
    const trail = trailOf(flowPath(wire(20)))
    for (let i = 1; i < trail.length; i++) expect(trail[i].y).toBeGreaterThanOrEqual(trail[i - 1].y)
    expect(trail.filter((p) => p.y > 0.5 && p.y < 19.5).length).toBeGreaterThan(8)
    expect(Math.max(...trail.map((p) => Math.abs(p.turn)))).toBeLessThan(90)
    expect(trail[trail.length - 1]).toMatchObject({ x: 120, y: 20, turn: 0 })
  })

  it('has no step in its direction or its curvature', () => {
    for (const [h, a, b] of [[2, 1, 1], [6, 3, 3], [20, 8, 8], [24, 4, 12], [32, 12, 4], [39, 8, 8]]) smooth(flowPath({ ...wire(h), radii: [a, b] }))
  })
})

describe('a corner', () => {
  const turn = (r: number, by = 0, leg = 60) => flowPath({ points: [{ x: 0, y: by }, { x: 60 + leg - by, y: by }, { x: 60 + leg - by, y: 60 + leg }], radii: [r] })

  it('has no step in its curvature, also in tight places', () => {
    for (const r of [2, 8, 20, 32]) smooth(turn(r))
    smooth(flowPath({ points: [{ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 50 }, { x: 60, y: 50 }], radii: [8, 8] }))
  })

  it('keeps wires that turn side by side at one distance', () => {
    const gap = 6
    const [inner, outer] = [trail(turn(8, gap)), trail(turn(8 + gap))]
    for (const p of inner.filter((q) => q.x > 20 && q.y < 100)) {
      const near = Math.min(...outer.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))
      expect(Math.abs(near - gap)).toBeLessThan(0.3)
    }
  })
})

/** Points, direction and curvature along a path of lines and cubic curves. */
function trail(d: string) {
  const out: { x: number; y: number; angle: number; bend: number }[] = []
  let at = [0, 0]
  for (const [, c, rest] of d.matchAll(/([MLC])([^MLC]+)/g)) {
    const n = rest.trim().split(/\s+/).map(Number)
    if (c === 'M') { at = n; continue }
    const q = c === 'L' ? [at, at, n, n] : [at, n.slice(0, 2), n.slice(2, 4), n.slice(4)]
    const size = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1])
    for (let k = 0; size > 0.05 && k <= 40; k++) {
      const t = Math.min(0.9999, Math.max(0.0001, k / 40))
      const e = [0, 1].map((i) => 3 * ((1 - t) ** 2 * (q[1][i] - q[0][i]) + 2 * t * (1 - t) * (q[2][i] - q[1][i]) + t * t * (q[3][i] - q[2][i])))
      const g = [0, 1].map((i) => 6 * ((1 - t) * (q[2][i] - 2 * q[1][i] + q[0][i]) + t * (q[3][i] - 2 * q[2][i] + q[1][i])))
      const p = [0, 1].map((i) => (1 - t) ** 3 * q[0][i] + 3 * t * (1 - t) ** 2 * q[1][i] + 3 * t * t * (1 - t) * q[2][i] + t ** 3 * q[3][i])
      out.push({ x: p[0], y: p[1], angle: Math.atan2(e[1], e[0]), bend: c === 'L' ? 0 : (e[0] * g[1] - e[1] * g[0]) / Math.hypot(e[0], e[1]) ** 3 })
    }
    at = q[3]
  }
  return out
}
const bendsOf = (d: string) => trail(d).map((p) => ({ turn: Math.abs(p.angle * 180 / Math.PI) }))
function smooth(d: string) {
  const all = trail(d)
  const most = Math.max(...all.map((p) => Math.abs(p.bend)))
  for (let i = 1; i < all.length; i++) {
    expect(Math.abs(all[i].angle - all[i - 1].angle), d).toBeLessThan(0.15)
    expect(Math.abs(all[i].bend - all[i - 1].bend), d).toBeLessThan(0.15 * most)
  }
}
