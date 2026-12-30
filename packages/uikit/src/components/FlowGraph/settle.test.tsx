// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FlowConnectors } from './FlowConnectors'
import { randomGraph, REAL_GRAPHS, type TestGraph } from './graphs.testkit'
import { layoutFlow } from './layout'
import { flowCost, settleLayout } from './settle'
import type { FlowLayout } from './types'
import { useFlowLayout } from './useFlowLayout'

vi.setConfig({ testTimeout: 60_000 })

let host: HTMLDivElement
beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  vi.useFakeTimers()
  host = document.body.appendChild(document.createElement('div'))
})
afterEach(() => { host.remove(); vi.useRealTimers() })

const part = (g: TestGraph, k: number) => {
  const nodes = g.nodes.slice(0, k)
  const ids = new Set(nodes.map((n) => n.id))
  return { nodes, edges: g.edges.filter((e) => ids.has(e.from) && ids.has(e.to)) }
}

it('makes a grown graph as good as a fresh one, but only for a clear gain', () => {
  let grown = 0
  let settled = 0
  let fresh = 0
  let used = 0
  for (const g of [...Array.from({ length: 30 }, (_, i) => randomGraph(i * 5 + 1)), ...REAL_GRAPHS]) {
    let l: FlowLayout | null = null
    for (let k = Math.floor(g.nodes.length / 2); k <= g.nodes.length; k++) l = layoutFlow({ ...part(g, k), previous: l })
    const best = layoutFlow(g)
    const better = settleLayout(l!, best)
    if (better) used++
    grown += flowCost(l!)
    fresh += flowCost(best)
    settled += flowCost(better ?? l!)
    expect(settleLayout(better ?? l!, best)).toBeNull()
    // It lands where the graph is.
    if (better) expect(Object.keys(better.nodes).some((id) => Math.abs(better.nodes[id].x - l!.nodes[id].x) < 1)).toBe(true)
  }
  console.info({ grown: Math.round(grown), settled: Math.round(settled), fresh: Math.round(fresh), used })
  expect(settled).toBeLessThan(grown)
  expect(settled).toBeLessThan(fresh * 1.13)
})

it('waits for a pause, moves once, and then rests', () => {
  // This graph is among those that growth makes clearly worse.
  const g = [...Array.from({ length: 30 }, (_, i) => randomGraph(i * 5 + 1))].find((q) => {
    let l: FlowLayout | null = null
    for (let k = q.nodes.length - 5; k <= q.nodes.length; k++) l = layoutFlow({ ...part(q, k), previous: l })
    return settleLayout(l!, layoutFlow(q)) && !settleLayout(l!, layoutFlow(q), 0.35)
  })!
  const seen: { flow: FlowLayout; calm: boolean }[] = []
  function Host({ k, settle }: { k: number; settle?: false }) {
    const { layout, calm } = useFlowLayout((previous) => layoutFlow({ ...part(g, k), previous }), String(k), { settle })
    if (seen[seen.length - 1]?.flow !== layout) seen.push({ flow: layout, calm })
    return null
  }
  const root = createRoot(host)
  const n = g.nodes.length
  for (let k = n - 5; k <= n; k++) {
    act(() => root.render(<Host k={k} />))
    act(() => { vi.advanceTimersByTime(300) })
  }
  const before = seen.length
  act(() => { vi.advanceTimersByTime(1300) })
  expect(seen.length).toBe(before + 1)
  expect(seen[before].calm).toBe(true)
  expect(flowCost(seen[before].flow)).toBeLessThan(flowCost(seen[before - 1].flow))
  act(() => { vi.advanceTimersByTime(20_000) })
  expect(seen.length).toBe(before + 1)
  act(() => root.unmount())
})

it('takes a removed wire back to a card that is still there', () => {
  const g = REAL_GRAPHS[0]
  const last = g.edges[g.edges.length - 1]
  const root = createRoot(host)
  const show = (l: FlowLayout, animate = true) => act(() => root.render(<svg><FlowConnectors layout={l} animate={animate} /></svg>))
  const all = layoutFlow(g)
  const fewer = layoutFlow({ ...g, edges: g.edges.slice(0, -1), previous: all })
  const leaving = () => [...host.querySelectorAll('[data-wire-leaving]')].map((e) => e.getAttribute('data-wire-leaving'))
  show(all)
  show(fewer)
  expect(leaving()).toEqual([last.id])
  act(() => { vi.advanceTimersByTime(600) })
  expect(leaving()).toEqual([])
  // Back again before it was gone.
  show(all); show(fewer); show(all)
  expect(leaving()).toEqual([])
  // With both of its cards gone there is nothing to go back to.
  const nodes = g.nodes.filter((n) => n.id !== last.from && n.id !== last.to)
  const ids = new Set(nodes.map((n) => n.id))
  show(layoutFlow({ nodes, edges: g.edges.filter((e) => ids.has(e.from) && ids.has(e.to)) }))
  expect(leaving()).not.toContain(last.id)
  show(all, false); show(fewer, false)
  act(() => { vi.advanceTimersByTime(600) })
  expect(leaving()).toEqual([])
  act(() => root.unmount())
})
