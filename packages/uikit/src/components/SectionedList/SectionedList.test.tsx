import * as hoverModule from '../../lib/useHoverSlider'
// @vitest-environment jsdom
import { act, createRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SectionedList, ListSection, ListShowMore } from './SectionedList'

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})
const move = (node: Element, pointerType = 'mouse') =>
  act(() => {
    node.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType }))
  })

it('uses one cursor fill for section rows and Show more, and respects touch and disabled targets', () => {
  act(() =>
    root.render(
      <SectionedList rowSelector="[data-existing-row]">
        <ListSection title="Mentions">
          <div data-existing-row="">
            <button>Tom</button>
          </div>
        </ListSection>
        <ListSection title="Threads">
          <button data-sectioned-list-row="" disabled>
            Unavailable
          </button>
        </ListSection>
        <ListShowMore />
      </SectionedList>
    )
  )
  const slider = host.querySelector('[data-uikit-hover-slider]')!
  expect(host.querySelectorAll('[data-uikit-hover-slider]')).toHaveLength(1)
  const buttons = host.querySelectorAll('button')
  move(buttons[0])
  expect(slider.hasAttribute('data-ready')).toBe(true)
  move(buttons[2])
  expect(slider.hasAttribute('data-ready')).toBe(true)
  move(buttons[1])
  expect(slider.hasAttribute('data-ready')).toBe(false)
  move(buttons[2], 'touch')
  expect(slider.hasAttribute('data-ready')).toBe(false)
  act(() => buttons[2].focus())
  expect(slider.hasAttribute('data-ready')).toBe(true)
  expect(host.querySelectorAll('section')[0].getAttribute('aria-labelledby')).toBe(
    host.querySelector('h3')!.id
  )
})

it('expands locally without replacing the sibling input or losing its draft and focus', () => {
  function Example() {
    const [expanded, setExpanded] = useState(false)
    return (
      <>
        <SectionedList>
          <ListSection title="Threads">
            <a data-sectioned-list-row="" href="#one">
              One
            </a>
            {expanded && (
              <a data-sectioned-list-row="" href="#two">
                Two
              </a>
            )}
          </ListSection>
          <ListShowMore
            aria-expanded={expanded}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Show less' : 'Show more'}
          </ListShowMore>
        </SectionedList>
        <textarea defaultValue="Keep this draft" />
      </>
    )
  }
  act(() => root.render(<Example />))
  const input = host.querySelector('textarea')!
  act(() => input.focus())
  const more = host.querySelector('button')!
  act(() => more.click())
  expect(host.querySelector('textarea')).toBe(input)
  expect(input.value).toBe('Keep this draft')
  expect(document.activeElement).toBe(input)
  expect(host.querySelectorAll('a')).toHaveLength(2)
  expect(host.querySelector('button')).toBe(more)
  expect(more.getAttribute('aria-expanded')).toBe('true')
})

it('clears the internal hover ref even when an external React 19 callback owns cleanup', () => {
  const internal = createRef<HTMLDivElement>()
  const externalCleanup = vi.fn()
  const external = vi.fn(() => externalCleanup)
  const spy = vi.spyOn(hoverModule, 'useHoverSlider').mockReturnValue({
    ref: internal,
    track: vi.fn(),
    slider: <span />,
    pointerHandlers: { onPointerMove: vi.fn(), onPointerLeave: vi.fn() },
  })
  try {
    act(() =>
      root.render(
        <SectionedList ref={external}>
          <ListShowMore />
        </SectionedList>
      )
    )
    expect(internal.current).toBe(host.querySelector('[data-sectioned-list]'))
    expect(external).toHaveBeenCalledTimes(1)
    act(() => root.render(null))
    expect(externalCleanup).toHaveBeenCalledTimes(1)
    expect(external).toHaveBeenCalledTimes(1)
    expect(internal.current).toBeNull()
  } finally {
    spy.mockRestore()
  }
})

it('tracks plain CollectionRows by default, and leaves a caller selector in charge', () => {
  const view = (rowSelector?: string) =>
    act(() =>
      root.render(
        <SectionedList rowSelector={rowSelector}>
          <ListSection title="Inbox" end="2" footer={<span>more</span>}>
            <div data-collection-item="">Row</div>
          </ListSection>
        </SectionedList>,
      ),
    )
  view()
  const list = host.querySelector('[data-sectioned-list]')!
  expect(list.hasAttribute('data-collection-hover')).toBe(true)
  expect(host.querySelector('section')!.textContent).toBe('Inbox2Rowmore')
  view('[data-wrapper]')
  expect(list.hasAttribute('data-collection-hover')).toBe(false)
})
