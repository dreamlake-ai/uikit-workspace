import { describe, expect, it } from 'vitest'
import { cablePath, clipPosition } from './cableClips'
const from = { x: 0, y: 5 },
  to = { x: 440, y: 180 }
const clip = { id: 'c', x: 150, y: 60, edgeIds: ['a', 'b'] }
describe('shared cable routes', () => {
  it('retains distinct lanes and increases spacing on expansion', () => {
    const a = cablePath(from, to, [clip], 'a', 'horizontal')
    expect(a).not.toBe(cablePath(from, to, [clip], 'b', 'horizontal'))
    expect(a).not.toBe(cablePath(from, to, [{ ...clip, expanded: true }], 'a', 'horizontal'))
    expect(a).toContain('58.5')
  })
  it('preserves coordinate orientation and routes through each selected clip', () => {
    const second = { ...clip, id: 'second', x: 250, y: 90 }
    expect(clipPosition(clip, 'vertical')).toEqual({ x: 60, y: 150 })
    const path = cablePath(
      clipPosition(from, 'vertical'),
      clipPosition(to, 'vertical'),
      [clip, second],
      'a',
      'vertical'
    )
    expect(path).toContain('58.5')
    expect(path).toContain('88.5')
    expect(path).not.toContain('NaN')
  })
})
