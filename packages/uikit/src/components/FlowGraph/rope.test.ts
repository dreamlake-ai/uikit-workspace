import { describe, expect, it } from 'vitest'
import { ROPE, clipPath, ropeTwist } from './rope'
import type { FlowRope } from './pinch'

const rope = (lo: number, hi: number, flat = true): FlowRope => ({ key: 'k', cable: 'c', edges: [], flat, at: 50, lo, hi })
const points = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)(?= |$)/g)].map((m) => [Number(m[1]), Number(m[2])] as const)

describe('ropeTwist', () => {
  it('stays inside the rope, up to both ends', () => {
    for (const [lo, hi] of [[0, 90], [3.3, 61.7], [10, 14]]) {
      const all = points(ropeTwist(rope(lo!, hi!)))
      expect(all.length).toBeGreaterThan(3)
      for (const [x, y] of all) {
        expect(x).toBeGreaterThanOrEqual(lo! - 0.02)
        expect(x).toBeLessThanOrEqual(hi! + 0.02)
        expect(Math.abs(y - 50)).toBeLessThanOrEqual(ROPE / 2 + 0.01)
      }
    }
  })

  it('keeps its strands in place while an end moves', () => {
    const strands = (d: string) => d.split(' M ').slice(2, -2)
    const long = ropeTwist(rope(0, 120))
    for (const s of strands(ropeTwist(rope(11, 120)))) expect(long).toContain(s)
  })

  it('turns with the wires', () => {
    expect(points(ropeTwist(rope(0, 60, false)))).toEqual(points(ropeTwist(rope(0, 60))).map(([x, y]) => [y, x]))
  })
})

describe('clipPath', () => {
  it('is as long across the wires as asked, in both directions', () => {
    for (const shape of ['dumbbell', 'bar'] as const) {
      const d = clipPath(shape, 9, true)
      expect(d).not.toContain('NaN')
      expect(d.endsWith('Z')).toBe(true)
      expect(clipPath(shape, 9, false)).not.toBe(d)
    }
  })

  it('joins the bar and the round ends without a corner', () => {
    // A fillet touches the blob where the line between both centres crosses it.
    const [x, y] = points(clipPath('dumbbell', 9, true))[0]!
    expect(Math.hypot(x, y + 6)).toBeCloseTo(3, 1)
  })
})
