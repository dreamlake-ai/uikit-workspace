import { describe, expect, it } from 'vitest'
import { WIRE_STYLE, flowPath, layoutFlow, measureFlow, pinchLayout, type FlowClip, type FlowRope } from '.'
import { pullAt } from './pinch'
import { ROPE } from './rope'

const nodes = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, w: 150, h: 40 }))
const edges = ['b', 'c', 'd', 'e', 'f'].map((to) => ({ id: `a-${to}`, from: 'a', to }))
const plain = layoutFlow({ nodes, edges, layerGap: 200, wireGap: 4 })

describe('pinchLayout', () => {
  it('pulls a wire to the clip without a swing to the other side', () => {
    for (const tension of [0, 0.5, 0.6, 1]) {
      const way = Array.from({ length: 101 }, (_, i) => pullAt(i / 100, tension))
      expect(way[0]).toBe(1)
      expect(way[100]).toBe(0)
      for (let i = 1; i < way.length; i++) expect(way[i]).toBeLessThanOrEqual(way[i - 1])
    }
  })

  it('holds five wires in the width of three', () => {
    const { layout, clips } = pinchLayout(plain, { lines: 3, rope: false })
    expect(clips).toHaveLength(1)
    expect(clips[0]!.edges).toHaveLength(5)
    expect(clips[0]!.width).toBeCloseTo(2 * 4 + 1.7)
    const at = Object.values(layout.routes).map((r) => {
      const points = [...flowPath(r).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
      return Math.min(...points.filter(([x]) => Math.abs(x! - clips[0]!.x) < 1).map(([, y]) => Math.abs(y! - clips[0]!.y)))
    })
    for (const d of at) expect(d).toBeLessThanOrEqual(4.6)
  })

  it('twists the wires between two clips into one rope, at most two wires wide', () => {
    const { layout, clips, ropes } = pinchLayout(layoutFlow({ nodes, edges, layerGap: 460, wireGap: 4 }))
    expect(ropes).toHaveLength(1)
    const [rope] = ropes as [FlowRope]
    expect([rope.lo, rope.hi]).toEqual(clips.map((c) => c.x).sort((a, b) => a - b))
    expect(ROPE).toBeLessThanOrEqual(2 * WIRE_STYLE.ok.width)
    for (const r of Object.values(layout.routes)) {
      const inside = [...flowPath(r).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].filter(([, x]) => Number(x) >= rope.lo && Number(x) <= rope.hi)
      for (const [, , y] of inside) expect(Number(y)).toBeCloseTo(rope.at, 1)
    }
    expect(pinchLayout(plain).ropes).toEqual([])
  })

  it('keeps a long ribbon thin from one clip to the other', () => {
    const { layout, clips } = pinchLayout(layoutFlow({ nodes, edges, layerGap: 460, wireGap: 4 }), { lines: 3 })
    expect(clips).toHaveLength(2)
    const [a, b] = clips.map((c) => c.x).sort((p, q) => p - q) as [number, number]
    expect(b - a).toBeGreaterThan(90)
    for (const r of Object.values(layout.routes)) {
      const points = [...flowPath(r).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
      for (const [x, y] of points) if (x! >= a && x! <= b) expect(Math.abs(y! - clips[0]!.y)).toBeLessThanOrEqual(4.1)
    }
  })

  it('changes no end, no corner and no crossing, and leaves the given layout alone', () => {
    const before = JSON.stringify(plain)
    const { layout } = pinchLayout(plain)
    expect(JSON.stringify(plain)).toBe(before)
    for (const [id, r] of Object.entries(layout.routes)) expect(r.points).toEqual(plain.routes[id]!.points)
    expect(measureFlow(Object.values(layout.routes).map((r) => r.points), []).crossings).toBe(0)
  })

  it('leaves a bundle alone that would hardly bend', () => {
    expect(pinchLayout(layoutFlow({ nodes: nodes.slice(0, 5), edges: edges.slice(0, 4), layerGap: 200 })).clips).toEqual([])
  })

  const long = layoutFlow({ nodes, edges, layerGap: 460, wireGap: 4 })
  const right = long.nodes.a!.x + long.nodes.a!.w
  /** Where the wires are at `x`. */
  const across = (layout: typeof plain, x: number) => Object.values(layout.routes).flatMap((r) =>
    [...flowPath(r).matchAll(/L (-?[\d.]+) (-?[\d.]+)/g)].filter((m) => Math.abs(Number(m[1]) - x) < 0.02).map((m) => Number(m[2])))

  it('has its first clip next to the source, and keeps gaps between the lines in it', () => {
    const { layout, clips } = pinchLayout(long, { lines: 3, rope: false })
    expect(clips[0]!.x - right).toBeCloseTo(26, 1)
    const lanes = [...new Set(across(layout, clips[0]!.x))].sort((a, b) => a - b)
    expect(lanes).toHaveLength(3)
    expect(lanes[1]! - lanes[0]!).toBeCloseTo(4)
  })

  it('puts a clip where a person left it, with its wires', () => {
    const key = pinchLayout(long).clips[0]!.key
    const { layout, clips } = pinchLayout(long, { places: { [key]: 80 } })
    expect(clips[0]!.x - right).toBeCloseTo(80, 1)
    expect(clips[0]!.home).toBeCloseTo(26, 1)
    expect(across(layout, clips[0]!.x)).toHaveLength(5)
  })

  it('stops a clip at the card, at the corners and at the other clip', () => {
    const [a, b] = pinchLayout(long).clips as [FlowClip, FlowClip]
    const first = (place: number) => pinchLayout(long, { places: { [a.key]: place } }).clips[0]!.x
    expect(first(-500)).toBeCloseTo(right + 12, 1)
    expect(first(5000)).toBeCloseTo(b.x - 20, 1)
    const both = pinchLayout(long, { places: { [a.key]: 5000, [b.key]: 5000 } }).clips
    expect(both[1]!.x - both[0]!.x).toBeGreaterThanOrEqual(19.9)
  })

  it('measures each clip from its own end, so that a longer ribbon keeps both', () => {
    const [a, b] = pinchLayout(long).clips as [FlowClip, FlowClip]
    const places = { [a.key]: 50, [b.key]: 60 }
    const far = (gap: number) => {
      const { clips } = pinchLayout(layoutFlow({ nodes, edges, layerGap: gap, wireGap: 4 }), { places })
      return clips.map((c) => (c.x - c.origin) * c.way)
    }
    expect(far(460)).toEqual([expect.closeTo(50, 1), expect.closeTo(60, 1)])
    expect(far(700)).toEqual([expect.closeTo(50, 1), expect.closeTo(60, 1)])
  })
})
