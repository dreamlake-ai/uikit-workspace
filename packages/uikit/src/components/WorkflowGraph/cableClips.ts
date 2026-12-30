import { fitRadii } from '../FlowGraph/geometry'
import type { FlowRoute } from '../FlowGraph/types'
import { roundedPath, type WfOrientation } from './layout'
import type { WorkflowCableClip } from './spec'

type Point = { x: number; y: number }
export function clipPosition(point: Point, orientation: WfOrientation): Point {
  return orientation === 'vertical' ? { x: point.y, y: point.x } : point
}

// Clip order defines the route and edgeIds order defines each wire's lane.
// Work in flow coordinates, transform back to the selected screen orientation.
export function cablePoints(
  from: Point,
  to: Point,
  clips: WorkflowCableClip[],
  edgeId: string,
  orientation: WfOrientation
): Point[] {
  const first = clipPosition(from, orientation)
  const last = clipPosition(to, orientation)
  const points = [first, { x: first.x + 12, y: first.y }]
  for (const clip of clips) {
    const lane = clip.edgeIds.indexOf(edgeId)
    if (lane < 0) continue
    const y = clip.y + (lane - (clip.edgeIds.length - 1) / 2) * (clip.expanded ? 12 : 3)
    const enter = clip.x - 12
    points.push(
      { x: enter, y: points[points.length - 1].y },
      { x: enter, y },
      { x: clip.x + 12, y }
    )
  }
  points.push(
    { x: last.x - 12, y: points[points.length - 1].y },
    { x: last.x - 12, y: last.y },
    last
  )
  return points.map((p) => clipPosition(p, orientation))
}

export function cablePath(...args: Parameters<typeof cablePoints>) {
  return roundedPath(cablePoints(...args), 5)
}

/** The same wire as a route for `FlowConnectors`. */
export function clipRoute(id: string, ends: [string, string], ...args: Parameters<typeof cablePoints>): FlowRoute {
  const points = cablePoints(...args)
  const route = { id, from: ends[0], to: ends[1], points, radii: points.slice(2).map(() => 5), back: false }
  fitRadii(route)
  return route
}
