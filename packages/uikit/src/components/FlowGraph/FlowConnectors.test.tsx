// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FlowConnectors, FlowLegend } from './FlowConnectors'
import { REAL_GRAPHS } from './graphs.testkit'
import { flowPath } from './geometry'
import { layoutFlow } from './layout'
import { trailOf } from './Packets'
import { FLOW_CSS, FLOW_STATES, WIRE_STYLE } from './states'
import type { FlowState } from './types'

const layout = layoutFlow(REAL_GRAPHS[0])
let host: HTMLDivElement
beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
})
afterEach(() => { host.remove(); vi.useRealTimers() })

it('draws every connector on the server', () => {
  const html = renderToString(<svg><FlowConnectors layout={layout} /></svg>)
  expect(html.match(/data-wire-id/g)).toHaveLength(REAL_GRAPHS[0].edges.length)
  expect(html).not.toContain('NaN')
  expect(html).not.toContain('<mask')
})

it('tells the states apart without colour', () => {
  const looks = FLOW_STATES.map((s) => {
    const { dash, width, end, track } = WIRE_STYLE[s]
    return JSON.stringify([dash, width, end, track])
  })
  expect(new Set(looks).size).toBe(FLOW_STATES.length)
  for (const s of FLOW_STATES) expect(WIRE_STYLE[s].color).toMatch(/^var\(--status-/)
  expect(renderToString(<FlowLegend />)).toContain('needs a person')
})

it('sweeps a new state along its wire, draws a new wire in, and opens a cable', () => {
  vi.useFakeTimers()
  const root = createRoot(host)
  const open = vi.fn()
  const id = REAL_GRAPHS[0].edges[0].id
  const show = (l: typeof layout, states: Record<string, FlowState>) =>
    act(() => root.render(<svg><FlowConnectors layout={l} states={states} onCableClick={open} /></svg>))
  const fewer = { ...layout, routes: Object.fromEntries(Object.entries(layout.routes).slice(0, -1)) }
  show(fewer, {})
  expect(host.querySelectorAll('mask')).toHaveLength(0)
  show(fewer, { [id]: 'running' })
  expect(host.querySelectorAll('mask')).toHaveLength(1)
  expect(host.querySelector(`[data-wire-id="${id}"]`)!.getAttribute('data-wire-state')).toBe('running')
  act(() => { vi.advanceTimersByTime(600) })
  expect(host.querySelectorAll('mask')).toHaveLength(0)
  show(layout, { [id]: 'running' })
  expect(host.querySelectorAll('mask')).toHaveLength(1)
  act(() => { host.querySelector('[role=button]')!.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
  expect(open).toHaveBeenCalledWith(layout.cables[0].id)
  act(() => root.unmount())
})

it('keeps a wire on screen when it joins or leaves a cable', () => {
  const root = createRoot(host)
  const show = (cable: 'auto' | 'off') =>
    act(() => root.render(<svg><FlowConnectors layout={layoutFlow({ ...REAL_GRAPHS[0], cable })} /></svg>))
  const wires = () => REAL_GRAPHS[0].edges.map((e) => host.querySelector(`[data-wire-id="${e.id}"]`))
  show('auto')
  const before = wires()
  for (const cable of ['off', 'auto'] as const) {
    show(cable)
    expect(host.querySelectorAll('mask')).toHaveLength(0)
    expect(wires().every((w, i) => w === before[i])).toBe(true)
  }
  act(() => root.unmount())
})

it('stays quiet: what repeats is moved by the compositor, and a host that renders draws nothing again', () => {
  // A repeated CSS animation sends an event through the page each time, and a moving dash paints each frame.
  expect(FLOW_CSS).not.toContain('infinite')
  const animate = vi.fn((_frames: Keyframe[], _options: KeyframeAnimationOptions) => ({ cancel() {}, effect: null }))
  ;(Element.prototype as unknown as { animate: unknown }).animate = animate
  const root = createRoot(host)
  const states: Record<string, FlowState> = Object.fromEntries(REAL_GRAPHS[0].edges.map((e) => [e.id, 'running']))
  const emphasis = vi.fn(() => undefined)
  const show = () => act(() => root.render(<svg><FlowConnectors layout={layout} states={states} emphasis={emphasis} /></svg>))
  show()
  expect(animate).toHaveBeenCalled()
  for (const [frames] of animate.mock.calls)
    for (const frame of frames) expect(Object.keys(frame).sort()).toEqual(['offset', 'opacity', 'transform'])
  animate.mockClear()
  emphasis.mockClear()
  show()
  expect(emphasis).not.toHaveBeenCalled()
  expect(animate).not.toHaveBeenCalled()
  act(() => root.unmount())
  delete (Element.prototype as unknown as { animate?: unknown }).animate
})

it('follows each wire from its start to its end', () => {
  for (const route of Object.values(layout.routes)) {
    const trail = trailOf(flowPath(route))
    const [first, last] = [route.points[0], route.points[route.points.length - 1]]
    expect(trail[0].x).toBeCloseTo(first.x, 1)
    expect(trail[0].y).toBeCloseTo(first.y, 1)
    expect(trail[trail.length - 1].x).toBeCloseTo(last.x, 1)
    expect(trail[trail.length - 1].y).toBeCloseTo(last.y, 1)
    for (let i = 1; i < trail.length; i++) {
      expect(trail[i].at).toBeGreaterThanOrEqual(trail[i - 1].at)
      expect(Math.abs(trail[i].turn - trail[i - 1].turn)).toBeLessThanOrEqual(90)
    }
  }
})

it('takes the arrowhead from wires that end close together on one side of a card only', () => {
  const wire = (id: string, from: number, to: number, y: number) =>
    ({ id, from: `from-${id}`, to: 'card', points: [{ x: from, y }, { x: to, y }], radii: [], shared: [] })
  const heads = (...routes: ReturnType<typeof wire>[]) => {
    const all = { ...layout, cables: [], routes: Object.fromEntries(routes.map((r) => [r.id, r])) } as unknown as typeof layout
    return (renderToString(<svg><FlowConnectors layout={all} /></svg>).match(/flow-mark/g) ?? []).length
  }
  expect(heads(wire('a', 0, 100, 50), wire('b', 0, 100, 54))).toBe(0)
  expect(heads(wire('a', 0, 100, 50), wire('b', 400, 250, 54))).toBe(2)
})
