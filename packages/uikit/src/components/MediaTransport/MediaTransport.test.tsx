// @vitest-environment jsdom
import { act, useRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MediaTransport, useMediaKeys } from './MediaTransport'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root
let container: HTMLDivElement
beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const byLabel = (label: string) =>
  document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)

function Player(props: {
  onTogglePlay: () => void
  onStep: (d: -1 | 1) => void
  onSkip: (to: 'start' | 'end') => void
  playing?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useMediaKeys(ref, props)
  return (
    <div ref={ref} tabIndex={0} data-testid="player">
      <MediaTransport playing={!!props.playing} {...props} />
      <input aria-label="note" />
    </div>
  )
}

const key = (el: Element, k: string) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))
  })

describe('MediaTransport', () => {
  it('shows Stop only on request and keeps it independent of Play and Skip', () => {
    const onStop = vi.fn(),
      onTogglePlay = vi.fn(),
      onSkip = vi.fn()
    const props = { playing: true, onTogglePlay, onSkip }
    act(() => root.render(<MediaTransport {...props} />))
    expect(byLabel('Stop')).toBeNull()
    act(() => root.render(<MediaTransport {...props} compact onStop={onStop} />))
    act(() => byLabel('Stop')!.click())
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(onTogglePlay).not.toHaveBeenCalled()
    expect(onSkip).not.toHaveBeenCalled()
    act(() =>
      root.render(
        <MediaTransport
          {...props}
          disabled
          stopLabel="End run"
          onStop={onStop}
          icons={{ stop: 'End' }}
        />
      )
    )
    expect(byLabel('End run')!.textContent).toBe('End')
    act(() => byLabel('End run')!.click())
    expect(onStop).toHaveBeenCalledTimes(1)
  })

  it('can replace individual glyphs and style buttons without changing their actions', () => {
    const toggle = vi.fn(),
      skip = vi.fn(),
      step = vi.fn()
    const render = (playing: boolean) =>
      act(() =>
        root.render(
          <MediaTransport
            playing={playing}
            onTogglePlay={toggle}
            onSkip={skip}
            onStep={step}
            icons={{
              start: '|<',
              back: '<',
              play: '▶',
              pause: 'Ⅱ',
              forward: '>',
              end: '>|',
            }}
            buttonClassName="rounded-full"
          />
        )
      )
    render(false)
    const buttons = [...container.querySelectorAll('button')]
    expect(buttons.map((b) => b.textContent)).toEqual(['|<', '<', '▶', '>', '>|'])
    expect(buttons.every((b) => b.classList.contains('rounded-full'))).toBe(true)
    act(() => buttons.forEach((b) => b.click()))
    expect(toggle).toHaveBeenCalledTimes(1)
    expect(skip.mock.calls).toEqual([['start'], ['end']])
    expect(step.mock.calls).toEqual([[-1], [1]])
    render(true)
    expect(byLabel('Pause (Space)')?.textContent).toBe('Ⅱ')
  })

  it('shows read-only timestamps and supports hours without a seek callback', () => {
    act(() =>
      root.render(
        <MediaTransport
          playing={false}
          onTogglePlay={() => {}}
          timeline={{ currentTime: 61.9, duration: 3661 }}
        />
      )
    )
    expect(container.querySelector('[data-transport-time="current"]')?.textContent).toBe('01:01')
    expect(container.querySelector('[data-transport-time="duration"]')?.textContent).toBe('1:01:01')
    expect(container.querySelector('[role="slider"]')).toBeNull()
  })

  it('formats elapsed and total time, seeks by the supplied step and respects disabled', () => {
    const onSeek = vi.fn()
    const render = (disabled: boolean) =>
      act(() =>
        root.render(
          <MediaTransport
            playing={false}
            onTogglePlay={() => {}}
            disabled={disabled}
            timeline={{
              currentTime: 1,
              duration: 12,
              step: 0.25,
              onSeek,
              formatTime: (v) => v.toFixed(2) + ' s',
            }}
          />
        )
      )
    render(false)
    const thumb = container.querySelector('[role="slider"]')!
    expect(thumb.getAttribute('aria-valuetext')).toBe('1.00 s')
    expect(container.querySelector('[data-transport-time="duration"]')?.textContent).toBe('12.00 s')
    key(thumb, 'ArrowRight')
    key(thumb, 'Home')
    key(thumb, 'End')
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      act(() => {
        thumb.dispatchEvent(new KeyboardEvent('keydown', { ...init, key: 'End', bubbles: true }))
      })
    }
    expect(onSeek.mock.calls).toEqual([[1.25], [0], [12]])
    render(true)
    key(thumb, 'ArrowRight')
    key(thumb, 'Home')
    expect(onSeek).toHaveBeenCalledTimes(3)
  })
  it.each(['pointercancel', 'lostpointercapture', 'pointerup'])(
    'focuses the seek thumb, reaches an off-grid end and stops tracking on %s',
    (finish) => {
      const onSeek = vi.fn()
      act(() =>
        root.render(
          <MediaTransport
            playing={false}
            onTogglePlay={() => {}}
            timeline={{ currentTime: 0.5, duration: 1.04, step: 0.1, onSeek }}
          />
        )
      )
      const slider = container.querySelector<HTMLElement>('[data-slot="slider"]')!
      const thumb = slider.querySelector<HTMLElement>('[role="slider"]')!
      slider.setPointerCapture = vi.fn()
      const track = slider.querySelector<HTMLElement>('[data-slot="slider-track"]')!
      vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 104, 4))
      const pointer = (type: string, x: number, id = 1) => {
        const e = new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: x,
          button: 0,
        })
        Object.defineProperty(e, 'pointerId', { value: id })
        act(() => {
          slider.dispatchEvent(e)
        })
      }
      pointer('pointerdown', 30)
      expect(document.activeElement).toBe(thumb)
      pointer('pointermove', 65, 2)
      pointer('pointerup', 65, 2)
      pointer('pointermove', 105)
      pointer(finish, 105)
      pointer('pointermove', 15)
      expect(onSeek.mock.calls).toEqual([[0.3], [1.04]])
    }
  )
  it('names each control with its shortcut and reflects play state', () => {
    act(() =>
      root.render(
        <MediaTransport
          playing={false}
          onTogglePlay={() => {}}
          onStep={() => {}}
          onSkip={() => {}}
        />
      )
    )
    expect(byLabel('Play (Space)')).not.toBeNull()
    expect(byLabel('Play (Space)')!.getAttribute('aria-pressed')).toBe('false')
    expect(byLabel('Back one frame (←)')).not.toBeNull()
    expect(byLabel('Forward one frame (→)')).not.toBeNull()
    expect(byLabel('Go to start (Home)')).not.toBeNull()
    expect(byLabel('Go to end (End)')).not.toBeNull()
    expect(document.querySelector('[role="group"]')!.getAttribute('aria-label')).toBe('Playback')
  })

  it('hides step and skip when no handler is given', () => {
    act(() => root.render(<MediaTransport playing onTogglePlay={() => {}} />))
    expect(byLabel('Pause (Space)')).not.toBeNull()
    expect(byLabel('Back one frame (←)')).toBeNull()
    expect(byLabel('Go to start (Home)')).toBeNull()
  })
})

describe('useMediaKeys', () => {
  it('answers Space, arrows and Home/End only inside its own player', () => {
    const onTogglePlay = vi.fn()
    const onStep = vi.fn()
    const onSkip = vi.fn()
    act(() => root.render(<Player onTogglePlay={onTogglePlay} onStep={onStep} onSkip={onSkip} />))
    const player = document.querySelector('[data-testid="player"]')!
    key(player, ' ')
    key(player, 'ArrowLeft')
    key(player, 'ArrowRight')
    key(player, 'Home')
    key(player, 'End')
    expect(onTogglePlay).toHaveBeenCalledTimes(1)
    expect(onStep.mock.calls).toEqual([[-1], [1]])
    expect(onSkip.mock.calls).toEqual([['start'], ['end']])

    // Outside the player nothing fires.
    key(document.body, ' ')
    expect(onTogglePlay).toHaveBeenCalledTimes(1)
  })

  it('leaves typing alone', () => {
    const onTogglePlay = vi.fn()
    const onStep = vi.fn()
    act(() => root.render(<Player onTogglePlay={onTogglePlay} onStep={onStep} onSkip={() => {}} />))
    const input = document.querySelector('input[aria-label="note"]')!
    key(input, ' ')
    key(input, 'ArrowLeft')
    expect(onTogglePlay).not.toHaveBeenCalled()
    expect(onStep).not.toHaveBeenCalled()
  })
})

it.each([false, true])(
  'makes the slider and buttons agree for sparse events, phases %s',
  (segmented) => {
    const onStep = vi.fn()
    const onSeek = vi.fn()
    const onSegmentSelect = vi.fn()
    act(() =>
      root.render(
        <MediaTransport
          playing={false}
          onTogglePlay={vi.fn()}
          onStep={onStep}
          timeline={{
            currentTime: 0.04,
            duration: 1.67,
            step: 0.001,
            onSeek,
            segments: segmented ? [{ id: 'a', label: 'Reach', start: 0 }] : undefined,
            onSegmentSelect,
          }}
        />
      )
    )
    const slider = container.querySelector('[role=slider]')!
    for (const key of ['ArrowRight', 'ArrowLeft']) {
      act(() => {
        slider.dispatchEvent(
          new KeyboardEvent('keydown', {
            key,
            bubbles: true,
            cancelable: true,
          })
        )
      })
    }
    expect(onStep.mock.calls).toEqual([[1], [-1]])
    expect(onSeek).not.toHaveBeenCalled()
    expect(onSegmentSelect).not.toHaveBeenCalled()
  }
)
