// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MediaScrubber, TimelineMarkers } from './index'

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const thumb = () => host.querySelector<HTMLElement>('[role="slider"]')!
const markers = () => [...host.querySelectorAll<HTMLElement>('[data-slot="timeline-event"]')]
function key(name: string) {
  act(() => {
    thumb().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
  })
}

it('seeks in seconds, including a partial final frame, and stays controlled', () => {
  const onSeek = vi.fn()
  act(() =>
    root.render(
      <MediaScrubber
        value={1}
        duration={2.003}
        step={0.25}
        onSeek={onSeek}
        label="Capture time"
        events={[-1, 1, 1, 3, NaN]}
      />
    )
  )
  expect(thumb().getAttribute('aria-label')).toBe('Capture time')
  expect(thumb().getAttribute('aria-valuetext')).toBe('1.000 s')
  expect(markers()).toHaveLength(1)
  key('ArrowRight')
  key('ArrowLeft')
  key('Home')
  key('End')
  expect(onSeek.mock.calls).toEqual([[1.25], [0.75], [0], [2.003]])
  expect(thumb().getAttribute('aria-valuenow')).toBe('1')
})

it('allows arbitrary drag positions between events and reaches the exact last pixel', () => {
  const onSeek = vi.fn()
  act(() =>
    root.render(
      <MediaScrubber value={0} duration={10.1} step={0.25} events={[1, 4]} onSeek={onSeek} />
    )
  )
  const rail = host.querySelector<HTMLElement>('[data-slot="slider"]')!
  const track = host.querySelector<HTMLElement>('[data-slot="slider-track"]')!
  rail.setPointerCapture = vi.fn()
  vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 404 } as DOMRect)
  act(() => {
    rail.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 190 }))
    rail.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 504 }))
    rail.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 504 }))
  })
  expect(onSeek.mock.calls).toEqual([[2.25], [10.1]])
})

it.each([0, -1, NaN, Infinity])('disables empty or invalid durations (%s)', (duration) => {
  const seek = vi.fn()
  act(() =>
    root.render(<MediaScrubber value={NaN} duration={duration} events={[0, 1]} onSeek={seek} />)
  )
  expect(thumb().getAttribute('aria-valuenow')).toBe('0')
  expect(thumb().getAttribute('aria-disabled')).toBe('true')
  expect(markers()).toHaveLength(0)
  key('ArrowRight')
  key('End')
  expect(seek).not.toHaveBeenCalled()
})

it('respects disabled, clamps values, and defaults to 60 fps when step is invalid', () => {
  const seek = vi.fn()
  const render = (disabled: boolean) =>
    act(() =>
      root.render(
        <MediaScrubber value={-5} duration={10} onSeek={seek} step={NaN} disabled={disabled} />
      )
    )
  render(true)
  key('ArrowRight')
  expect(seek).not.toHaveBeenCalled()
  render(false)
  key('ArrowRight')
  expect(seek.mock.calls[0][0]).toBeCloseTo(1 / 60, 10)
})

it('keeps both window edges and orders finite events without changing the input', () => {
  const times = Object.freeze([9, 3, 6, 6, 2, 5.99, 1, NaN, Infinity])
  act(() => root.render(<TimelineMarkers start={2} end={6} times={times} />))
  expect(markers().map((m) => m.style.left)).toEqual(['0%', '25%', '100%'])
  act(() => root.render(<TimelineMarkers start={3} end={7} times={times} />))
  expect(markers().map((m) => m.style.left)).toEqual(['0%', '74.75%'])
})

it('bounds dense markers by available pixels and reveals more data after resize and zoom', () => {
  let resize!: (width: number) => void
  const disconnect = vi.fn()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(onResize: (entries: { contentRect: { width: number } }[]) => void) {
        resize = (width) => onResize([{ contentRect: { width } }])
      }
      observe() {}
      disconnect = disconnect
    }
  )
  const times = Array.from({ length: 100_001 }, (_, i) => i / 1000)
  act(() => root.render(<TimelineMarkers start={0} end={100} times={times} />))
  expect(markers().length).toBeLessThan(80)
  act(() => resize(140))
  const compact = markers().length
  expect(compact).toBeLessThanOrEqual(12)
  expect(compact).toBeGreaterThan(6)
  act(() => resize(400))
  expect(markers().length).toBeGreaterThan(compact)
  act(() => root.render(<TimelineMarkers start={1} end={1.004} times={times} />))
  expect(markers().map((m) => m.dataset.time)).toEqual(['1', '1.001', '1.002', '1.003', '1.004'])
  act(() => root.render(<TimelineMarkers start={0} end={400} times={[14, 13, 32, 14]} />))
  expect(markers().map((m) => m.dataset.time)).toEqual(['13', '32'])
  act(() => root.render(null))
  expect(disconnect).toHaveBeenCalled()
})

it('steps by event when requested but leaves precise seeks available', () => {
  const onStep = vi.fn()
  const onSeek = vi.fn()
  const props = { value: 0.04, duration: 1.67, step: 0.001, onStep, onSeek }
  act(() => root.render(<MediaScrubber {...props} />))
  key('ArrowRight')
  key('ArrowLeft')
  expect(onStep.mock.calls).toEqual([[1], [-1]])
  expect(onSeek).not.toHaveBeenCalled()
  key('ArrowDown')
  expect(onSeek).toHaveBeenCalledExactlyOnceWith(0.039)
  act(() => root.render(<MediaScrubber {...props} disabled />))
  key('ArrowRight')
  expect(onStep).toHaveBeenCalledTimes(2)
  expect(onSeek).toHaveBeenCalledTimes(1)
})

it('separates continuous pointer time from the keyboard increment', () => {
  const onSeek = vi.fn()
  act(() =>
    root.render(<MediaScrubber value={0} duration={1} step={0.1} continuous onSeek={onSeek} />)
  )
  const rail = host.querySelector<HTMLElement>('[data-slot="slider"]')!
  const track = host.querySelector<HTMLElement>('[data-slot="slider-track"]')!
  rail.setPointerCapture = vi.fn()
  vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 1000 } as DOMRect)
  act(() => {
    rail.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 180 }))
    rail.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 180 }))
  })
  key('ArrowRight')
  key('End')
  expect(onSeek.mock.calls).toEqual([[0.08], [0.1], [1]])
})

it('lands on the neighboring grid point when starting between steps', () => {
  const onSeek = vi.fn()
  act(() =>
    root.render(
      <MediaScrubber value={0.085} duration={0.235} step={0.1} continuous onSeek={onSeek} />
    )
  )
  key('ArrowRight')
  key('ArrowLeft')
  act(() =>
    root.render(
      <MediaScrubber value={0.235} duration={0.235} step={0.1} continuous onSeek={onSeek} />
    )
  )
  key('ArrowLeft')
  expect(onSeek.mock.calls).toEqual([[0.1], [0], [0.2]])
})
