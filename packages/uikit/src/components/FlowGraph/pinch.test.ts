import { describe, expect, it } from 'vitest'
import { flowPath, layoutFlow, measureFlow, pinchLayout } from '.'
import { bendAt } from './pinch'

const nodes = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, w: 150, h: 40 }))
const edges = ['b', 'c', 'd', 'e', 'f'].map((to) => ({ id: `a-${to}`, from: 'a', to }))
const plain = layoutFlow({ nodes, edges, layerGap: 200, wireGap: 4 })

describe('pinchLayout', () => {
  it('starts in the clip, swings out under tension, and ends on the straight line', () => {
    expect(bendAt(0, 0.4, 1)).toBeCloseTo(0.4)
    expect(bendAt(1, 0.4, 1)).toBe(1)
    expect(Math.max(...Array.from({ length: 50 }, (_, i) => bendAt(i / 50, 0.4, 1)))).toBeGreaterThan(1.02)
    expect(bendAt(0.999, 0.4, 0.5)).toBeCloseTo(1, 1)
  })

  it('holds five wires in the width of three', () => {
    const { layout, clips } = pinchLayout(plain, { lines: 3 })
    expect(clips).toHaveLength(1)
    expect(clips[0]!.edges).toHaveLength(5)
    expect(clips[0]!.width).toBeCloseTo(2 * 4 + 1.7)
    const at = Object.values(layout.routes).map((r) => {
      const points = [...flowPath(r).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
      return Math.min(...points.filter(([x]) => Math.abs(x! - clips[0]!.x) < 1).map(([, y]) => Math.abs(y! - clips[0]!.y)))
    })
    for (const d of at) expect(d).toBeLessThanOrEqual(4.6)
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
})
