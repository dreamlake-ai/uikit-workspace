// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Waterfall, type WaterfallPlayerProps, type WaterfallSignal } from './index'
import { matchesSignal, nearestSample, sharedTopicPath, signalBounds, signalPath } from './signals'
import { rulerTicks } from '../MediaTransport/usePlayhead'

const topic = '/observations/ee_pose_follower_left_abs_se3'
const targetTopic = topic.replace('follower', 'leader')
const row: WaterfallSignal = {
  id: 'left',
  part: 'Left',
  quantity: 'Position',
  topic,
  targetTopic,
  unit: 'mm',
  precision: 0,
  time: [0, 1, 2],
  axes: [
    { label: 'X', measured: [0, 25, 50], target: [5, 35, 68] },
    { label: 'Y', measured: [1, 28, 32], target: [1, 30, 33] },
    { label: 'Z', measured: [10, 20, 30], target: [12, 22, 32] },
  ],
}
const rows = [
  row,
  {
    ...row,
    id: 'rotation',
    quantity: 'Quaternion',
    unit: undefined,
    axes: [...row.axes, { label: 'W', measured: [0, 1, 1] }],
  },
]
const phases = [
  { id: 'reach', label: 'Reach', start: 0 },
  { id: 'lift', label: 'Lift', start: 1 },
]
let root: Root
let el: HTMLDivElement
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  el = document.createElement('div')
  document.body.append(el)
  root = createRoot(el)
})
afterEach(() => {
  act(() => root.unmount())
  el.remove()
})
const render = (props: Partial<WaterfallPlayerProps> = {}) => {
  const playback = {
    playing: false,
    onTogglePlay: vi.fn(),
    currentTime: 1,
    duration: 2,
    onSeek: vi.fn(),
    step: 0.1,
    ...props.playback,
  }
  act(() =>
    root.render(<Waterfall signals={rows} phases={phases} {...props} playback={playback} />)
  )
  return playback
}
const $ = (selector: string) => el.querySelector<HTMLElement>(selector)!
const click = (name: string) => act(() => $('[aria-label="' + name + '"]').click())
const values = () =>
  [...el.querySelectorAll('.wf-reading')].map((r) =>
    r.querySelector('.np-measured')?.textContent?.trim()
  )
const key = (value: string) =>
  act(() => {
    $('[role=slider]').dispatchEvent(
      new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true })
    )
  })

it('keeps different quantities in distinct rows even for one pose topic', () => {
  render()
  expect(el.querySelectorAll('[data-waterfall-track]')).toHaveLength(2)
  expect(el.querySelectorAll('[data-waterfall-row="left"] [data-axis]')).toHaveLength(3)
  expect(el.querySelectorAll('[data-waterfall-row="rotation"] [data-axis]')).toHaveLength(4)
  expect(el.querySelector('[data-transport-segment]')).toBeNull()
  expect($('[data-waterfall-label]').getAttribute('title')).toContain(targetTopic)
  expect($('[data-waterfall-header]').textContent).toContain('/observations/')
  expect(
    $('[data-media-transport]').compareDocumentPosition($('[data-waterfall-axis]')) &
      Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
  expect(el.querySelectorAll('[role=slider]')).toHaveLength(1)
})

it('keeps clock, axis and height on a round trip with mutually exclusive views', () => {
  const p = render()
  const pick = $('select') as HTMLSelectElement
  expect(values()[0]).toContain('25')
  act(() => {
    pick.value = 'Y'
    pick.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(values()[0]).toContain('28')
  click('Taller curves')
  click('Timeline')
  expect(el.querySelectorAll('[data-waterfall-track], [data-waterfall-insert]')).toHaveLength(0)
  expect(el.querySelectorAll('[data-transport-segment]')).toHaveLength(2)
  expect($('[aria-current=step]').textContent).toBe('Lift')
  click('Curves')
  expect(p.onSeek).not.toHaveBeenCalled()
  expect(p.onTogglePlay).not.toHaveBeenCalled()
  expect(values()[0]).toContain('28')
  expect($('[data-waterfall-player]').dataset.tall).toBe('true')
  click('Show readings')
  expect(values()).toEqual([])
  expect(el.querySelectorAll('[data-axis]')).toHaveLength(7)
})

it('seeks on the ruler, handles steps on the same clock and does not double-handle keys', () => {
  const p = render()
  key('End')
  key('ArrowRight')
  key('ArrowLeft')
  key('Home')
  key(' ')
  expect(vi.mocked(p.onSeek).mock.calls).toEqual([[2], [1.1], [0.9], [0]])
  expect(p.onTogglePlay).toHaveBeenCalledTimes(1)
  click('Timeline')
  click('Lift')
  expect(p.onSeek).toHaveBeenLastCalledWith(1)
})
it('lets a simulation run a single action and disables the whole ruler while loading', () => {
  const run = vi.fn()
  const p = render({ signals: [], onPhaseSelect: run })
  expect(el.querySelector('.wf-switch')).toBeNull()
  click('Lift')
  expect(run).toHaveBeenCalledWith(phases[1])
  expect(p.onSeek).not.toHaveBeenCalled()
  render({ signals: [], onPhaseSelect: run, playback: { ...p, duration: 0 } })
  expect($('[role=slider]').getAttribute('aria-disabled')).toBe('true')
  key('ArrowLeft')
  expect(p.onSeek).not.toHaveBeenCalled()
})
it('displays empty data without fabricated readings or phases', () => {
  render({ signals: [], phases: [] })
  expect($('[role=status]').textContent).toBe('No samples')
  render({ signals: [{ ...row, time: [], axes: [{ label: 'X', measured: [] }] }] })
  expect(values()[0]).toContain('–')
  expect(el.querySelector('.wf-point')).toBeNull()
})

it('searches the complete measurement and command paths independent of display labels', () => {
  expect(sharedTopicPath(rows)).toBe('/observations/')
  expect(sharedTopicPath([...rows, { ...row, topic: 'unrelated' }])).toBe('')
  expect(matchesSignal(row, targetTopic)).toBe(true)
  expect(matchesSignal(row, 'POSITION left')).toBe(true)
  expect(matchesSignal(row, 'position right')).toBe(false)
  expect(matchesSignal(row, '[')).toBe(false)
})
it('uses sample times, shares bounds and leaves gaps', () => {
  expect(nearestSample([0, 1, 1.4], 1.3)).toBe(2)
  expect(nearestSample([0, 1, 1.4], 1.5)).toBe(-1)
  expect(nearestSample([], 0.1)).toBe(-1)
  expect(signalBounds(row)).toEqual([0, 68])
  expect(signalBounds({ ...row, range: [-20, 60] })).toEqual([-20, 60])
  expect(signalPath([0, 1, 2, 3], [0, 1, NaN, 2], [0, 3], [0, 2])).toBe('M0 100L333.33 50M1000 0')
})
it('preserves a one-sample force spike during reduction', () => {
  const time = Array.from({ length: 20001 }, (_, i) => i / 20000)
  const path = signalPath(
    time,
    time.map((_, i) => (i === 4651 ? 50 : 0)),
    [0, 1],
    [0, 50]
  )
  expect(path).toContain('232.55 0')
  expect(path.split('L').length).toBeLessThan(2500)
})
it('keeps the endpoints and uses whole frame ticks when stepping by one', () => {
  expect(rulerTicks(0, 400)).toEqual([0])
  expect(rulerTicks(2, 600, 1)).toEqual([0, 1, 2])
  expect(rulerTicks(10, 140)).toEqual([0, 5, 10])
  expect(rulerTicks(10, 294, 0.01, 12)).toEqual([0, 5, 10])
  expect(rulerTicks(10, 100, 0.01, 12)).toEqual([0])
})
