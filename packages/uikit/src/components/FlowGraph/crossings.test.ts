import { describe, expect, it } from 'vitest'
import { crossings, waitingWires, without } from './crossings'
import { mixLayouts } from './geometry'
import { layoutFlow } from './layout'
import type { FlowLayout } from './types'

/** One source that starts its targets one after the other, and a join at the end. */
const fan = (n: number, previous?: FlowLayout, join = false) =>
  layoutFlow({
    nodes: [
      { id: 'from', w: 160, h: 60 },
      ...Array.from({ length: n }, (_, i) => ({ id: `t${i}`, w: 160, h: 60 })),
      ...(join ? [{ id: 'join', w: 160, h: 60 }] : []),
    ],
    edges: [
      ...Array.from({ length: n }, (_, i) => ({ id: `e${i}`, from: 'from', to: `t${i}` })),
      ...(join ? Array.from({ length: n }, (_, i) => ({ id: `j${i}`, from: `t${i}`, to: 'join' })) : []),
    ],
    previous,
  })

describe('connectors on the way to a new layout', () => {
  it('finds a pair that crosses, and no pair that only turns at a card', () => {
    expect(crossings(fan(5)).size).toBe(0)
    const route = (id: string, points: [number, number][]) => ({ id, from: id, to: id, points: points.map(([x, y]) => ({ x, y })), radii: [] })
    expect([...crossings({ routes: { b: route('b', [[0, 5], [10, 5]]), a: route('a', [[5, 0], [5, 10]]) } } as never).keys()]).toEqual(['a|b'])
  })

  it('shows no crossing in any frame that the new layout does not have', () => {
    let layout = fan(2)
    let held = 0
    for (let n = 3; n <= 8; n++) {
      const next = fan(n, layout, n > 5)
      const meant = crossings(next)
      const waiting = waitingWires(layout, next)
      held += waiting.size
      for (let t = 0.05; t < 1; t += 0.05) {
        const extra = [...crossings(without(mixLayouts(layout, next, t), waiting)).keys()].filter((key) => !meant.has(key))
        expect(extra, `${n} targets at ${t.toFixed(2)}`).toEqual([])
      }
      layout = next
    }
    expect(held).toBeGreaterThan(0)
  })

  it('leaves out the connector and its place in a cable, and keeps the rest', () => {
    const layout = fan(4)
    const shown = without(layout, new Set(['e1']))
    expect(Object.keys(shown.routes)).toEqual(['e0', 'e2', 'e3'])
    expect(shown.cables[0].edges).not.toContain('e1')
    expect(shown.nodes).toBe(layout.nodes)
    expect(without(layout, new Set())).toBe(layout)
  })

  it('holds nothing back when cards only move together', () => {
    const a = fan(4)
    expect(waitingWires(a, a).size).toBe(0)
    const nodes = Object.fromEntries(Object.entries(a.nodes).map(([id, r]) => [id, { ...r, x: r.x + 80 }]))
    const routes = Object.fromEntries(Object.entries(a.routes).map(([id, r]) => [id, { ...r, points: r.points.map((p) => ({ ...p, x: p.x + 80 })) }]))
    expect(waitingWires(a, { ...a, nodes, routes }).size).toBe(0)
  })
})
