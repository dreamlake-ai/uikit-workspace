// @vitest-environment jsdom
import * as React from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { measureFlow } from '../FlowGraph/metrics'
import { layoutWorkflow, memberKey, stageKey } from './layout'
import { placePills } from './pills'
import { WorkflowCanvas } from './WorkflowCanvas'
import { WorkflowThumb } from './WorkflowThumb'
import type { WorkflowSpec } from './spec'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const mid = ['a', 'b', 'c', 'd', 'e']
const node = (id: string, stageId: string) => ({
  id, stageId, title: id, kind: 'compute' as const, compute: { udf: id },
  inputs: [{ name: 'in', type: 'samples' as const }], outputs: [{ name: 'out', type: 'samples' as const }],
})
const spec: WorkflowSpec = {
  version: 1, name: 'fan',
  stages: [{ id: 'one', title: 'one' }, { id: 'two', title: 'two' }],
  nodes: [node('src', 'one'), ...mid.map((id) => node(id, 'one')), node('sum', 'one'), node('end', 'two')],
  edges: [
    ...mid.flatMap((id) => [{ id: `src-${id}`, from: 'src', to: id }, { id: `${id}-sum`, from: id, to: 'sum' }]),
    { id: 'sum-end', from: 'sum', to: 'end' },
    { id: 'src-end', from: 'src', to: 'end' },
  ],
}

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  // Reduced motion: each layout is there at once.
  window.matchMedia = ((media: string) => ({ matches: true, media, addEventListener() {}, removeEventListener() {} })) as never
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as never
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })
const show = (el: React.ReactElement) => act(() => root.render(el))
const wire = (id: string) => host.querySelector(`[data-wire-id="${id}"] path`)?.getAttribute('d')

it.each(['horizontal', 'vertical'] as const)('keeps the connectors of a workflow clean (%s)', (orientation) => {
  const agents = { b: [1, 2, 3].map((n) => ({ agentId: `${n}`, label: `${n}`, state: 'progress' as const })) }
  const l = layoutWorkflow(spec, orientation, agents)
  const m = measureFlow(Object.values(l.flow.routes).map((r) => r.points), Object.values(l.flow.nodes))
  expect([m.throughCards, m.overlaps]).toEqual([0, 0])
  // Every agent card has its own space.
  for (const a of l.agentRects) for (const r of Object.values(l.flow.nodes)) {
    expect(a.x < r.x + r.w && r.x < a.x + a.w && a.y < r.y + r.h && r.y < a.y + a.h).toBe(false)
  }
  // Stage, its members, next stage.
  const f = orientation === 'horizontal' ? 'x' : 'y'
  expect(l.stageRects.one[f]).toBeLessThan(l.nodeRects.src[f])
  expect(l.nodeRects.sum[f]).toBeLessThan(l.stageRects.two[f])
  expect(l.stageRects.two[f]).toBeLessThan(l.nodeRects.end[f])
})

it('draws one pill for a ribbon of one type', () => {
  const l = layoutWorkflow(spec, 'horizontal')
  const pills = placePills(spec, l.links, l.flow, Object.values(l.flow.nodes))
  const fan = pills.find((p) => p.keys.includes('src-a'))!
  expect(mid.every((id) => fan.keys.includes(`src-${id}`))).toBe(true)
  // No connector is without its pill, and none has two.
  const keys = pills.flatMap((p) => p.keys)
  expect(keys.length).toBe(new Set(keys).size)
  expect(keys.length).toBe(spec.edges.length)
})

it('keeps the order of the cards when the spec grows', () => {
  const small = { ...spec, nodes: spec.nodes.filter((n) => n.id !== 'c'), edges: spec.edges.filter((e) => !e.id.includes('c')) }
  const before = layoutWorkflow(small, 'horizontal')
  const after = layoutWorkflow(spec, 'horizontal', undefined, { previous: before.flow })
  const order = (l: typeof before) => mid.filter((id) => id !== 'c').sort((a, b) => l.nodeRects[a].y - l.nodeRects[b].y)
  expect(order(after)).toEqual(order(before))
})

it('applies saved card places, bends and lifts', () => {
  show(<WorkflowCanvas spec={spec} orientation="horizontal" />)
  const bent = wire('src-a')
  const at = layoutWorkflow(spec, 'horizontal').nodeRects.end
  show(<WorkflowCanvas
    key="moved" spec={spec} orientation="horizontal"
    layoutOverrides={{ nodes: { end: { x: at.x + 120, y: at.y + 300 } }, bends: { 'src-a': 0.3 }, lifts: { 'src-a': 20 } }}
  />)
  const card = host.querySelector<HTMLElement>('[data-node="end"]')!
  expect([card.style.left, card.style.top]).toEqual([`${at.x + 120}px`, `${at.y + 300}px`])
  // The last connector still ends on the moved card's port.
  const tips = [...host.querySelectorAll('[data-wire-id="src-end"] path')].map((p) => p.getAttribute('d')!.match(/([\d.]+) ([\d.]+)$/)!)
  expect(tips.some(([, x, y]) => Math.abs(+x - at.x - 120) < 12 && Math.abs(+y - at.y - 336) < 8)).toBe(true)
  expect(wire('src-a')).not.toBe(bent)
})

it('leads the wires of a manual clip through the clip', () => {
  const clip = { id: 'k', edgeIds: ['src-a', 'src-b'], x: 420, y: 900 }
  show(<WorkflowCanvas spec={{ ...spec, presentation: { clips: [clip] } }} orientation="horizontal" onClipsChange={() => {}} />)
  for (const id of clip.edgeIds) expect(wire(id)).toMatch(/9\d\d|89\d/)
  expect(wire('src-c')).not.toMatch(/[ ,]9\d\d/)
})

it('takes the state of an edge from the host first', () => {
  const html = (p: object) => renderToString(<WorkflowCanvas spec={spec} statusByNodeId={{ src: 'done', a: 'done' }} showLegend={false} {...p} />)
  expect(html({})).not.toContain('uikit-red')
  expect(html({ stateByEdgeId: { 'src-a': 'error' } })).not.toBe(html({}))
})

it('groups only named edges on request', () => {
  const l = layoutWorkflow(spec, 'horizontal', undefined, { cable: 'named', cableByEdgeId: { 'src-a': 'x', 'src-b': 'x' } })
  expect(l.flow.cables.map((c) => c.edges.slice().sort())).toEqual([['src-a', 'src-b']])
  expect(layoutWorkflow(spec, 'horizontal', undefined, { cable: 'off' }).flow.cables).toEqual([])
})

it('draws the same routes in the thumb', () => {
  const html = renderToString(<WorkflowThumb spec={spec} orientation="horizontal" />)
  const l = layoutWorkflow(spec, 'horizontal')
  expect(html.match(/vector-effect/g)!.length).toBeGreaterThanOrEqual(l.links.length)
  expect(l.flow.nodes[stageKey('one')] && l.flow.nodes[memberKey('src')]).toBeTruthy()
})
