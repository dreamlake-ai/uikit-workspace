// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createUserActions, UserActionRow, type UserActionPlugins } from './UserActions'
import { TimelineRange } from './useTimelineWheel'

let root: Root
let host: HTMLDivElement
let actions: ReturnType<typeof createUserActions>
const seek = vi.fn()
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  actions = createUserActions()
  seek.mockReset()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 25))
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})

function render(actionPlugins?: UserActionPlugins, start = 0, disabled = false) {
  act(() => root.render(
    <TimelineRange.Provider value={{ start, end: 1 }}>
      <UserActionRow actions={actions} duration={10} origin={20} seek={seek} disabled={disabled}
        formatTime={time => time + ' s'} actionPlugins={actionPlugins} />
    </TimelineRange.Provider>
  ))
}
const marks = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.wf-user-mark'))
const click = async (element: HTMLElement) => { await act(async () => { element.click() }) }
const info = () => document.querySelector<HTMLElement>('.wf-action-info')

it('keeps the rail empty until an input and seeks bare diamonds directly in source units', async () => {
  render()
  expect(host.querySelector('.wf-user-track')?.textContent).toBe('')
  act(() => {
    actions.record(19, 'Too early')
    actions.record(20, 'Start')
    actions.record(25, 'Lift')
    actions.record(30, 'End')
    actions.record(31, 'Too late')
  })
  expect(marks().map(b => b.dataset.actionTime)).toEqual(['20','25','30'])
  expect(marks()[1].style.left).toBe('50%')
  expect(marks()[1].textContent).toBe('')
  expect(marks()[1].querySelector('.wf-user-diamond')).toBeTruthy()
  expect(marks()[1].getAttribute('aria-label')).toContain('Lift')
  await click(marks()[1])
  expect(info()).toBeNull()
  expect(seek).toHaveBeenCalledWith(25)
})

it('opens structured metadata without seeking, then jumps on explicit selection', async () => {
  actions.record(23, 'Grip', 'Drag started', { hand: 'Left', step: 0, attached: false })
  render()
  await click(marks()[0])
  expect(info()?.textContent).toContain('Drag started')
  expect([...info()!.querySelectorAll('dd')].map(e => e.textContent)).toEqual(['Left','0','false'])
  expect(seek).not.toHaveBeenCalled()
  await click(info()!.querySelector('button')!)
  expect(seek).toHaveBeenCalledWith(23)
  expect(info()).toBeNull()
})

it('groups close actions into one diamond and keeps each time independently selectable', async () => {
  actions.record(24.8, 'Pause')
  actions.record(25, 'Release')
  render()
  expect(marks()).toHaveLength(1)
  expect(marks()[0].dataset.actionCount).toBe('2')
  expect(marks()[0].textContent).toBe('')
  await click(marks()[0])
  expect(info()?.querySelectorAll('li')).toHaveLength(2)
  await click(info()!.querySelectorAll('button')[1])
  expect(seek).toHaveBeenCalledWith(25)
  render(undefined, .5)
  expect(marks()[0].dataset.actionTime).toBe('25')
})

it('allows custom visuals and metadata without giving ownership of the button to the plugin', async () => {
  actions.record(24, 'Pinch', undefined, { tip: 14 })
  render({
    renderMarker: items => <svg data-count={items.length} />,
    renderMetadata: e => <code>tip {String(e.metadata?.tip)}</code>,
  })
  expect(marks()[0].querySelector('svg')?.dataset.count).toBe('1')
  await click(marks()[0])
  expect(info()?.querySelector('code')?.textContent).toBe('tip 14')
  expect(info()?.querySelector('dl')).toBeNull()
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  })
  expect(info()).toBeNull()
  expect(seek).not.toHaveBeenCalled()
})

it('retains detail-only actions and disables seeks when playback is unavailable', async () => {
  actions.record(23, 'Drag', 'Released')
  render(undefined, 0, true)
  expect(marks()[0].disabled).toBe(true)
  render()
  await click(marks()[0])
  expect(info()?.textContent).toContain('Released')
  expect(seek).not.toHaveBeenCalled()
})
