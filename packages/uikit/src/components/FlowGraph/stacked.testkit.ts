/** The same graph through the layout and router that WorkflowCanvas used before. */
import { buildEdgePath } from '../PipelineGraph/edge-path'
import { layoutWorkflow, pathPolyline, portAnchor } from '../WorkflowGraph/layout'
import type { WorkflowSpec } from '../WorkflowGraph/spec'
import type { TestGraph } from './graphs.testkit'
import type { FlowPoint, FlowRect } from './types'

export function stackedGraph(g: TestGraph): { rects: Record<string, FlowRect>; paths: string[]; lines: FlowPoint[][] } {
  const spec: WorkflowSpec = {
    version: 1, name: g.name, stages: [{ id: '__stage', title: '' }],
    nodes: g.nodes.map((n) => ({ id: n.id, stageId: '__stage', title: n.id, kind: 'compute', compute: { udf: n.id } })),
    edges: g.edges,
  }
  const rects = layoutWorkflow(spec, 'horizontal').nodeRects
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
  return out.length ? out : pathPolyline(d)
}
