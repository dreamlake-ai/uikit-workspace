// @vitest-environment jsdom
import { act, createRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { FilterBar } from '../FilterBar'
import { ListSearchInput } from './ListSearchInput'
let root: Root
let container: HTMLDivElement
beforeEach(() => {
  ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})
function setup(query = 'pitch') {
  const onRemove = vi.fn()
  const onQuery = vi.fn()
  const ref = createRef<HTMLInputElement>()
  act(() =>
    root.render(
      <ListSearchInput
        query={query}
        onQuery={onQuery}
        searchRef={ref}
        filter={{ label: 'yours', onRemove }}
      />
    )
  )
  const input = ref.current!
  act(() => input.focus())
  return { input, onRemove, onQuery }
}
function backspace(input: HTMLInputElement, options: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', {
    key: 'Backspace',
    bubbles: true,
    cancelable: true,
    ...options,
  })
  act(() => input.dispatchEvent(event))
  return event
}
it('shows one separator only while ListSearchInput has chips', () => {
  const chips = ['public', 'yours'].map((label) => ({ label, onRemove: vi.fn() }))
  for (const filters of [undefined, chips, chips.slice(0, 1), []]) {
    act(() => root.render(<ListSearchInput query="pitch" onQuery={vi.fn()} filters={filters} />))
    expect(container.querySelectorAll('[data-search-separator]')).toHaveLength(
      filters?.length ? 1 : 0
    )
  }
})
it('omits the separator in a search-only FilterBar', () => {
  for (const filters of [undefined, []]) {
    act(() => root.render(<FilterBar query="" onQueryChange={vi.fn()} filters={filters} />))
    expect(container.querySelector('[data-search-separator]')).toBeNull()
  }
})
it('follows the visible FilterBar chip row or token as search takes focus', () => {
  const filters = ['all', 'yours'].map((value) => ({ value, label: value }))
  const render = (filterValue: string, keepFiltersWhileSearching = false) =>
    act(() =>
      root.render(
        <FilterBar
          filters={filters}
          filterValue={filterValue}
          keepFiltersWhileSearching={keepFiltersWhileSearching}
          query=""
          onQueryChange={vi.fn()}
        />
      )
    )
  const separators = () => container.querySelectorAll('[data-search-separator]')
  render('all')
  expect(separators()).toHaveLength(1)
  act(() => container.querySelector('input')!.focus())
  expect(separators()).toHaveLength(0)
  render('yours')
  expect(separators()).toHaveLength(1)
  render('all', true)
  expect(separators()).toHaveLength(1)
})
it('removes the badge at the start of a nonempty query without editing the query', () => {
  const { input, onRemove, onQuery } = setup()
  input.setSelectionRange(0, 0)
  expect(backspace(input).defaultPrevented).toBe(true)
  expect(onRemove).toHaveBeenCalledOnce()
  expect(onQuery).not.toHaveBeenCalled()
  expect(input.value).toBe('pitch')
})
it('removes the badge from an empty search', () => {
  const { input, onRemove } = setup('')
  backspace(input)
  expect(onRemove).toHaveBeenCalledOnce()
})
it('preserves ordinary deletion, selections, composition and modified keys', () => {
  const { input, onRemove } = setup()
  for (const [start, end, options] of [
    [2, 2, {}],
    [0, 3, {}],
    [0, 0, { isComposing: true }],
    [0, 0, { metaKey: true }],
  ] as const) {
    input.setSelectionRange(start, end)
    expect(backspace(input, options).defaultPrevented).toBe(false)
  }
  expect(onRemove).not.toHaveBeenCalled()
})
it('exposes only a removal button and returns focus to the input', () => {
  const { input, onRemove } = setup()
  const button = container.querySelector('button')!
  expect(button.getAttribute('aria-label')).toBe('Remove yours filter')
  expect(container.querySelector('[role="combobox"]')).toBeNull()
  act(() => {
    button.focus()
    button.click()
  })
  expect(onRemove).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(input)
})
it('Escape blurs without clearing the query', () => {
  const { input, onQuery } = setup()
  act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
  expect(document.activeElement).not.toBe(input)
  expect(onQuery).not.toHaveBeenCalled()
})
it('removes multiple chips from nearest to farthest, and each cross removes its own chip', () => {
  const first = vi.fn(),
    last = vi.fn()
  const ref = createRef<HTMLInputElement>()
  act(() =>
    root.render(
      <ListSearchInput
        query="pitch"
        onQuery={vi.fn()}
        searchRef={ref}
        filters={[
          { label: 'public', onRemove: first },
          { label: 'Owned by me', onRemove: last },
        ]}
      />
    )
  )
  const input = ref.current!
  act(() => input.focus())
  input.setSelectionRange(0, 0)
  backspace(input)
  expect(last).toHaveBeenCalledOnce()
  expect(first).not.toHaveBeenCalled()
  expect(input.value).toBe('pitch')
  const button = container.querySelector<HTMLButtonElement>('[aria-label="Remove public filter"]')!
  act(() => button.click())
  expect(first).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(input)
})

it('removes a tag independently and restores input focus without editing the query', () => {
  const remove = vi.fn()
  const keep = vi.fn()
  const filters = [
    { label: 'Public', onRemove: keep },
    { tag: true, label: 'size-m', onRemove: remove },
  ]
  act(() => root.render(<ListSearchInput query="crew" onQuery={vi.fn()} filters={filters} />))
  const button = container.querySelector<HTMLButtonElement>('[aria-label="Remove #size-m filter"]')!
  expect(container.querySelectorAll('button.uikit-search-filter')).toHaveLength(2)
  expect(container.querySelector('.uikit-search-field [data-search-separator]')?.textContent).toBe(
    '/'
  )
  act(() => button.click())
  expect(remove).toHaveBeenCalledTimes(1)
  expect(keep).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(container.querySelector('input'))
  expect(container.querySelector('input')!.value).toBe('crew')
})
