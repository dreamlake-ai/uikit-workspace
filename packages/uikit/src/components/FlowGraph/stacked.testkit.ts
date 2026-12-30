/** The same graph through the layout and router that WorkflowCanvas used before. */
import { buildEdgePath } from '../PipelineGraph/edge-path'
import { WF_NODE_H, WF_NODE_W } from '../WorkflowGraph/nodes/chrome'
import { portAnchor } from '../WorkflowGraph/layout'
import type { TestGraph } from './graphs.testkit'
import type { FlowPoint, FlowRect } from './types'

const MARGIN = 40
const LINE_GAP = 60
const SIDE_GAP = 68
const PER_LINE = 3

/** Longest-path layers, wrapped at three cards per line in the order of declaration. */
function stackedCards(g: TestGraph): Record<string, FlowRect> {
  const layer = new Map(g.nodes.map((n) => [n.id, 0]))
  for (let pass = 0, changed = true; changed && pass < g.nodes.length; pass++) {
    changed = false
    for (const e of g.edges) {
      const want = layer.get(e.from)! + 1
      if (want > layer.get(e.to)! && want < g.nodes.length + 1) { layer.set(e.to, want); changed = true }
    }
  }
  const lines: string[][] = []
  for (const l of [...new Set(layer.values())].sort((a, b) => a - b)) {
    const ids = g.nodes.filter((n) => layer.get(n.id) === l).map((n) => n.id)
    for (let i = 0; i < ids.length; i += PER_LINE) lines.push(ids.slice(i, i + PER_LINE))
  }
  const side = (n: number) => n * WF_NODE_H + (n - 1) * SIDE_GAP
  const centre = MARGIN + Math.max(...lines.map((l) => side(l.length))) / 2
  const rects: Record<string, FlowRect> = {}
  lines.forEach((ids, l) => ids.forEach((id, i) => {
    rects[id] = {
      x: MARGIN + l * (WF_NODE_W + LINE_GAP), y: centre - side(ids.length) / 2 + i * (WF_NODE_H + SIDE_GAP),
      w: WF_NODE_W, h: WF_NODE_H,
    }
  }))
  return rects
}

export function stackedGraph(g: TestGraph): { rects: Record<string, FlowRect>; paths: string[]; lines: FlowPoint[][] } {
  const rects = stackedCards(g)
  const grown = Object.entries(rects).map(([id, r]) => ({ id, x0: r.x - 8, y0: r.y - 8, x1: r.x + r.w + 8, y1: r.y + r.h + 8 }))
  const end = (r: FlowRect) => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h })
  const paths = g.edges.map((e) =>
    buildEdgePath(portAnchor(rects[e.from], 'out', 0, 1, 'horizontal'), portAnchor(rects[e.to], 'in', 0, 1, 'horizontal'), {
      obstacles: grown.filter((o) => o.id !== e.from && o.id !== e.to),
      fromRect: end(rects[e.from]), toRect: end(rects[e.to]),
    }))
  return { rects, paths, lines: paths.map(corners) }
}

/** The corner points of a path: a rounded corner's control point, not its two ends. */
export function corners(d: string): FlowPoint[] {
  const out: FlowPoint[] = []
  for (const c of d.match(/[MLQC][^MLQC]*/g) ?? []) {
    const v = (c.slice(1).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
    if (c[0] === 'Q') out.push({ x: v[0], y: v[1] })
    else out.push({ x: v[v.length - 2], y: v[v.length - 1] })
  }
  return out
}
