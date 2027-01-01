// @vitest-environment jsdom
import { act, Profiler, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FlowConnectors, layoutFlow, type FlowClipPlaces } from '.'

const nodes = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, w: 150, h: 40 }))
const edges = ['b', 'c', 'd', 'e', 'f'].map((to) => ({ id: `a-${to}`, from: 'a', to }))
const layout = layoutFlow({ nodes, edges, layerGap: 460, wireGap: 4 })

const mounted: Root[] = []
function render(el: ReactNode) {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  mounted.push(root)
  act(() => root.render(el))
  return { container }
}
const cleanup = () => { act(() => mounted.splice(0).forEach((r) => r.unmount())); document.body.replaceChildren() }
const send = (el: Element, e: Event) => act(() => { el.dispatchEvent(e) })
const pointer = (type: string) => (el: Element, { pointerId, ...at }: MouseEventInit & { pointerId: number }) =>
  send(el, Object.assign(new MouseEvent(type, { bubbles: true, ...at }), { pointerId }))
const fireEvent = {
  pointerDown: pointer('pointerdown'), pointerMove: pointer('pointermove'), pointerUp: pointer('pointerup'),
  keyDown: (el: Element, init: KeyboardEventInit) => send(el, new KeyboardEvent('keydown', { bubbles: true, ...init })),
  doubleClick: (el: Element) => send(el, new MouseEvent('dblclick', { bubbles: true })),
}

let now = 0
let queue = new Map<number, FrameRequestCallback>()
let next = 1
const frame = () => { now += 16; const run = [...queue.values()]; queue = new Map(); act(() => run.forEach((f) => f(now))) }
const rest = () => { for (let i = 0; i < 200 && queue.size; i++) frame() }

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  now = 0
  queue = new Map()
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { queue.set(next, f); return next++ })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => queue.delete(id))
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

function setup() {
  const renders = { n: 0 }
  const told: [string, number | null][] = []
  function Host() {
    const [places, setPlaces] = useState<FlowClipPlaces>({})
    return (
      <Profiler id="host" onRender={() => { renders.n++ }}>
        <svg>
          <FlowConnectors
            layout={layout} animate={false} pinch={{ places }}
            onClipPlace={(key, at) => {
              told.push([key, at])
              setPlaces(({ [key]: _, ...rest }) => (at === null ? rest : { ...rest, [key]: at }))
            }}
          />
        </svg>
      </Profiler>
    )
  }
  const { container } = render(<Host />)
  const clip = (i = 0) => container.querySelectorAll<SVGGElement>('[data-flow-clip]')[i]!
  const x = (i = 0) => Number(/-?[\d.]+/.exec(clip(i).getAttribute('transform')!)![0])
  const wire = () => container.querySelector('[data-flow-line="a-b"]')!.getAttribute('d')
  const at = (clientX: number) => ({ clientX, clientY: 0, pointerId: 1, button: 0 })
  const drag = (by: number, steps = 8) => {
    fireEvent.pointerDown(clip(), at(100))
    for (let i = 1; i <= steps; i++) { fireEvent.pointerMove(clip(), at(100 + (by * i) / steps)); frame() }
  }
  return { container, renders, told, clip, x, wire, at, drag }
}

describe('a clip in the hand', () => {
  it('goes with the pointer and takes its wires along, without a render', () => {
    const t = setup()
    const [from, before, renders] = [t.x(), t.wire(), t.renders.n]
    t.drag(80)
    expect(t.x()).toBeGreaterThan(from + 65)
    expect(t.wire()).not.toBe(before)
    expect(t.renders.n).toBe(renders)
    expect(t.told).toEqual([])
    const held = t.x()
    fireEvent.pointerUp(t.clip(), t.at(180))
    rest()
    expect(t.told).toHaveLength(1)
    expect(t.x()).toBeCloseTo(held, 0)
    expect(t.renders.n).toBe(renders + 1)
  })

  it('moves the packets of a running wire to its new path', () => {
    const setKeyframes = vi.fn()
    const animate = vi.fn(() => ({ cancel: vi.fn(), effect: { setKeyframes, getComputedTiming: () => ({ progress: 0 }) } }))
    Object.assign(Element.prototype, { animate })
    try {
      const { container } = render(
        <svg><FlowConnectors layout={layout} states={{ 'a-b': 'running' }} pinch={{}} onClipPlace={() => {}} /></svg>
      )
      const clip = container.querySelector('[data-flow-clip]')!
      const at = (clientX: number) => ({ clientX, clientY: 0, pointerId: 1, button: 0 })
      fireEvent.pointerDown(clip, at(0))
      fireEvent.pointerMove(clip, at(10))
      fireEvent.pointerMove(clip, at(60))
      frame()
      expect(setKeyframes).toHaveBeenCalled()
      const frames = setKeyframes.mock.calls.at(-1)![0] as Keyframe[]
      expect([frames[0]!.offset, frames.at(-1)!.offset]).toEqual([0, 1])
      expect(animate.mock.calls.length).toBe(container.querySelectorAll('[data-flow-packets] path').length)
    } finally {
      delete (Element.prototype as Partial<Element>).animate
    }
  })

  it('takes the rope along', () => {
    const t = setup()
    const ropes = () => [...t.container.querySelectorAll('[data-flow-rope]')].map((p) => p.getAttribute('d')!)
    const before = ropes()
    expect(before).toHaveLength(3)
    t.drag(80)
    ropes().forEach((d, i) => expect(d).not.toBe(before[i]))
    expect(ropes()[1]).toMatch(new RegExp(`^M ${t.x()} `))
  })

  it.each([['idle', 1.1], ['ok', 1.7], ['running', 1.7]] as const)('has a rope of two %s wires at most, in a neutral colour', (state, wire) => {
    const states = Object.fromEntries(Object.keys(layout.routes).map((id) => [id, state]))
    const { container } = render(<svg><FlowConnectors layout={layout} animate={false} states={states} pinch={{}} /></svg>)
    const line = container.querySelectorAll('[data-flow-rope]')[1]!
    expect(Number(line.getAttribute('stroke-width'))).toBeCloseTo(2 * wire)
    expect(line.getAttribute('stroke')).toBe('var(--status-wire)')
  })

  it('does not pass the other clip', () => {
    const t = setup()
    t.drag(5000)
    expect(t.x()).toBeCloseTo(t.x(1) - 20, 0)
  })

  it('does nothing for a press that is no drag', () => {
    const t = setup()
    const from = t.x()
    fireEvent.pointerDown(t.clip(), t.at(100))
    fireEvent.pointerMove(t.clip(), t.at(101))
    fireEvent.pointerUp(t.clip(), t.at(101))
    rest()
    expect(t.x()).toBe(from)
    expect(t.told).toEqual([])
  })

  it('moves with the arrow keys; Home and a double click put it back', () => {
    const t = setup()
    const [from, before] = [t.x(), t.wire()]
    fireEvent.keyDown(t.clip(), { key: 'ArrowRight' })
    // The second press comes while the first is on its way.
    frame()
    fireEvent.keyDown(t.clip(), { key: 'ArrowRight' })
    rest()
    expect(t.x()).toBeCloseTo(from + 16, 0)
    fireEvent.keyDown(t.clip(), { key: 'Home' })
    rest()
    expect([t.x(), t.wire()]).toEqual([from, before])
    fireEvent.keyDown(t.clip(), { key: 'ArrowRight', shiftKey: true })
    rest()
    fireEvent.doubleClick(t.clip())
    rest()
    expect([t.x(), t.wire()]).toEqual([from, before])
    expect(t.told.at(-1)![1]).toBeNull()
  })

  it('is only a drawing when the host does not keep its place', () => {
    const { container } = render(<svg><FlowConnectors layout={layout} pinch={{}} /></svg>)
    expect(container.querySelector('[data-flow-clip]')!.getAttribute('role')).toBeNull()
    expect(container.querySelector('.flow-clip-hit')).toBeNull()
  })
})
