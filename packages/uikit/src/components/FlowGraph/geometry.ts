/** Shapes of routed connectors: corners, ribbons, SVG paths, in-between frames. */
import { bendPoints } from './pinch'
import type { FlowCable, FlowLayout, FlowPoint, FlowRect, FlowRoute } from './types'

export const CORNER = 8

const len = (a: FlowPoint, b: FlowPoint) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const round = (v: number) => Math.round(v * 100) / 100
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Remove points that do not turn. Keeps the first and last point. */
export function straighten(points: FlowPoint[]): FlowPoint[] {
  const out: FlowPoint[] = []
  for (const p of points) {
    const q = { x: round(p.x), y: round(p.y) }
    const b = out[out.length - 1]
    if (b && len(b, q) < 0.02) continue
    const a = out[out.length - 2]
    if (a && b && ((Math.abs(a.x - b.x) < 0.02 && Math.abs(b.x - q.x) < 0.02) || (Math.abs(a.y - b.y) < 0.02 && Math.abs(b.y - q.y) < 0.02))) {
      out[out.length - 1] = q
      continue
    }
    out.push(q)
  }
  return out
}

/** Wires this near to each other turn a corner side by side: a lane, or two wires that are not in one cable. */
const BESIDE = 14

/** Corner radii: one centre for all wires that turn side by side, and never more than a segment has room for. */
export function setRadii(routes: Record<string, FlowRoute>) {
  interface Corner { r: FlowRoute; i: number; p: FlowPoint; dx: number; dy: number; depth: number }
  const groups = new Map<string, Corner[]>()
  for (const r of Object.values(routes)) {
    r.radii = r.points.slice(2).map(() => CORNER)
    for (let i = 1; i + 1 < r.points.length; i++) {
      const p = r.points[i]
      const a = r.points[i - 1]
      const b = r.points[i + 1]
      // The direction from the corner to the centre of its arc.
      const dx = Math.sign(a.x - p.x) || Math.sign(b.x - p.x)
      const dy = Math.sign(a.y - p.y) || Math.sign(b.y - p.y)
      const key = `${dx},${dy}`
      const g = groups.get(key)
      const c = { r, i, p, dx, dy, depth: p.x * dx + p.y * dy }
      if (g) g.push(c)
      else groups.set(key, [c])
    }
  }
  for (const g of groups.values()) {
    // Innermost first: it stands furthest towards the centre.
    g.sort((a, b) => b.depth - a.depth)
    for (let j = 0; j < g.length; j++) {
      const c = g[j]
      for (let k = j - 1; k >= 0; k--) {
        const o = g[k]
        if (o.depth - c.depth > 2 * BESIDE) break
        const ex = (o.p.x - c.p.x) * c.dx
        const ey = (o.p.y - c.p.y) * c.dy
        // The wires of a full card stand closer there than in their lanes. The middle of both steps keeps the curves parallel.
        if (ex > 0.5 && ey > 0.5 && Math.abs(ex - ey) < 0.6 * Math.max(ex, ey) && o.r !== c.r) {
          c.r.radii[c.i - 1] = o.r.radii[o.i - 1] + (ex + ey) / 2
          break
        }
      }
    }
  }
  for (const r of Object.values(routes)) fitRadii(r)
}

export function fitRadii(r: Pick<FlowRoute, 'points' | 'radii'>) {
  const { points, radii } = r
  for (let i = 0; i + 1 < points.length; i++) {
    const room = len(points[i], points[i + 1])
    const a = i > 0 ? radii[i - 1] : 0
    const b = i < radii.length ? radii[i] : 0
    if (a + b <= room) continue
    // The smaller corner keeps its size when it can.
    if (i > 0 && i < radii.length) {
      const small = Math.min(a, b, room / 2)
      if (a <= b) { radii[i - 1] = small; radii[i] = room - small }
      else { radii[i] = small; radii[i - 1] = room - small }
    } else if (i > 0) radii[i - 1] = room
    else radii[i] = room
  }
}

/** Mark where each wire runs beside another wire of its cable, and find the ribbon's middle. */
export function markRibbons(routes: Record<string, FlowRoute>, cables: FlowCable[]) {
  for (const cable of cables) {
    const reach = cable.gap * 1.15
    let longest = -1
    const segs = cable.edges.map((id) => {
      const pts = routes[id].points
      return pts.slice(1).map((b, i) => {
        const a = pts[i]
        const flat = Math.abs(a.y - b.y) < 0.02
        const u = flat ? a.x : a.y
        const v = flat ? b.x : b.y
        return { flat, at: flat ? a.y : a.x, u, v, lo: Math.min(u, v), hi: Math.max(u, v) }
      })
    })
    cable.edges.forEach((id, w) => {
      const found: [number, number][] = []
      segs[w].forEach((s, i) => {
        const pieces: [number, number][] = []
        for (let o = 0; o < segs.length; o++) {
          if (o === w) continue
          for (const q of segs[o]) {
            if (q.flat !== s.flat || Math.abs(q.at - s.at) > reach) continue
            const lo = Math.max(q.lo, s.lo)
            const hi = Math.min(q.hi, s.hi)
            if (hi - lo > 1) pieces.push([lo, hi])
          }
        }
        if (!pieces.length) return
        pieces.sort((a, b) => a[0] - b[0])
        const merged: [number, number][] = []
        for (const p of pieces) {
          const last = merged[merged.length - 1]
          if (last && p[0] <= last[1] + 3 * cable.gap) last[1] = Math.max(last[1], p[1])
          else merged.push([p[0], p[1]])
        }
        const slack = 3 * cable.gap
        for (const m of merged) {
          // A ribbon goes around its corners without a break.
          if (m[0] - s.lo < slack) m[0] = s.lo
          if (s.hi - m[1] < slack) m[1] = s.hi
          if (m[1] - m[0] > longest) {
            longest = m[1] - m[0]
            const c = (m[0] + m[1]) / 2
            cable.anchor = s.flat ? { x: c, y: s.at } : { x: s.at, y: c }
          }
          const d = s.hi - s.lo
          const t = (v: number) => i + (s.u < s.v ? v - s.lo : s.hi - v) / d
          found.push(s.u < s.v ? [t(m[0]), t(m[1])] : [t(m[1]), t(m[0])])
        }
      })
      found.sort((a, b) => a[0] - b[0])
      const joined: [number, number][] = []
      for (const f of found) {
        const last = joined[joined.length - 1]
        if (last && f[0] - last[1] < 1e-6) last[1] = f[1]
        else joined.push([f[0], f[1]])
      }
      const kept = trimEnds(routes[id].points, joined)
      routes[id].shared = kept.length ? kept : undefined
    })
    centreAnchor(cable, routes, reach)
  }
}

/** Shorter than this, wires that leave a card together are not worth a ribbon. */
const RIBBON = 44

/** End the ribbon before the corner where a wire leaves it, and drop short ones. */
function trimEnds(points: FlowPoint[], ranges: [number, number][]): [number, number][] {
  const last = points.length - 1
  const size = (i: number) => len(points[i], points[i + 1])
  const out: [number, number][] = []
  for (const [a, b] of ranges) {
    const i = Math.min(last - 1, Math.floor(a + 1e-6))
    const j = Math.max(0, Math.ceil(b - 1e-6) - 1)
    const from = a < 1e-6 ? 0 : a + (CORNER + 3) / size(i)
    const to = b > last - 1e-6 ? last : b - (CORNER + 3) / size(j)
    let total = 0
    for (let k = i; k <= j; k++) total += (Math.min(to, k + 1) - Math.max(from, k)) * size(k)
    if (total >= RIBBON && from < to) out.push([from, to])
  }
  return out
}

/** Move the anchor from one wire to the middle of the ribbon there. */
function centreAnchor(cable: FlowCable, routes: Record<string, FlowRoute>, reach: number) {
  const p = cable.anchor
  for (const flat of [true, false]) {
    const at: number[] = []
    for (const id of cable.edges) {
      const pts = routes[id].points
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i]
        const b = pts[i + 1]
        if (flat ? Math.abs(a.y - b.y) > 0.02 : Math.abs(a.x - b.x) > 0.02) continue
        const [u, v, c] = flat ? [a.x, b.x, p.x] : [a.y, b.y, p.y]
        if (Math.min(u, v) <= c && Math.max(u, v) >= c) at.push(flat ? a.y : a.x)
      }
    }
    const own = flat ? p.y : p.x
    if (!at.some((v) => Math.abs(v - own) < 0.02)) continue
    at.sort((a, b) => a - b)
    let i = at.findIndex((v) => Math.abs(v - own) < 0.02)
    let lo = i
    while (lo > 0 && at[lo] - at[lo - 1] <= reach) lo--
    while (i + 1 < at.length && at[i + 1] - at[i] <= reach) i++
    if (i === lo) continue
    const mid = (at[lo] + at[i]) / 2
    cable.anchor = flat ? { x: p.x, y: mid } : { x: mid, y: p.y }
    return
  }
}

const f = (v: number) => String(round(v))

/** From this offset on, a jog is two corners. Below it, it turns little by little into one soft curve. */
const SOFT = 40
/** How far the curve of a very small jog goes to each side. */
const REACH = 28
/** Straight end of a wire, for its arrowhead. */
const TIP = 8
/** A corner starts to turn this many radii before its point, so its curvature grows and falls without a step. */
const EASE = 1.5

/**
 * A corner at `p` from direction `u` to direction `w`, both of length 1. It passes where an arc with the tangent
 * length `t` passes, but its curvature starts at zero, is highest in the middle and ends at zero. `before` and
 * `behind` are the lengths it takes from each side.
 */
function corner(p: FlowPoint, u: FlowPoint, w: FlowPoint, t: number, before: number, behind: number) {
  const half = Math.acos(Math.max(-1, Math.min(1, u.x * w.x + u.y * w.y))) / 2
  // On the line through this handle the middle of the curve is the middle of the arc.
  const c = half < 0.01 ? t / 2 : (t * (1 / Math.cos(half) - 1)) / (Math.tan(half) * Math.sin(half))
  const handle = (room: number) => Math.min(t, c + 0.72 * (room - c))
  const on = (d: FlowPoint, k: number) => `${f(p.x + d.x * k)} ${f(p.y + d.y * k)}`
  const middle = `${f(p.x + (c * (w.x - u.x)) / 2)} ${f(p.y + (c * (w.y - u.y)) / 2)}`
  // Three points on one line at each end: no curvature there. Both halves mirror each other: no step in the middle.
  return {
    from: { x: p.x - u.x * before, y: p.y - u.y * before },
    to: { x: p.x + w.x * behind, y: p.y + w.y * behind },
    d: ` C ${on(u, -handle(before))} ${on(u, -c)} ${middle} C ${on(w, c)} ${on(w, handle(behind))} ${on(w, behind)}`,
  }
}

/**
 * A jog between two parallel segments: `p` to `q`, with the radii of its corners and the room before and behind it.
 * The line between its corners leans more when the offset is smaller, so the corners turn less. The shape follows the
 * offset without a step, also while cards move. Gives the two ends and the curve between them.
 */
export function softJog(p: FlowPoint, q: FlowPoint, way: number, r1: number, r2: number, before: number, behind: number) {
  const flat = Math.abs(p.x - q.x) < Math.abs(p.y - q.y)
  const offset = len(p, q)
  const u = 1 - offset / SOFT
  const reach = Math.min(REACH, before, behind)
  if (u <= 0 || offset < 0.02 || r1 + r2 < 0.1 || reach <= Math.max(r1, r2)) return null
  const t = u * u * (3 - 2 * u)
  const side = Math.sign(flat ? q.y - p.y : q.x - p.x)
  // Along the wire, and across it.
  const dir = (a: number, c: number): FlowPoint => (flat ? { x: way * a, y: side * c } : { x: side * c, y: way * a })
  const lean = (t * reach) / 2
  const slant = Math.hypot(2 * lean, offset)
  const along = dir(1, 0)
  const over = dir((2 * lean) / slant, offset / slant)
  const turn = (at: FlowPoint, r: number, first: boolean) => {
    // The two corners share the line between them as their radii do.
    const inner = Math.min(mix(EASE * r, reach - lean, t), slant * (r / (r1 + r2)))
    const outer = Math.min(mix(EASE * r, reach - lean, t), (first ? before : behind) - lean)
    const size = Math.min(mix(r, (reach - lean) / EASE, t), inner / 1.2, outer / 1.2)
    return first ? corner(at, along, over, size, outer, inner) : corner(at, over, along, size, inner, outer)
  }
  const a = dir(-lean, 0)
  const b = dir(lean, 0)
  const one = turn({ x: p.x + a.x, y: p.y + a.y }, r1, true)
  const two = turn({ x: q.x + b.x, y: q.y + b.y }, r2, false)
  return { from: one.from, to: two.to, d: `${one.d} L ${f(two.from.x)} ${f(two.from.y)}${two.d}` }
}

const unit = (a: FlowPoint, b: FlowPoint): FlowPoint => ({ x: Math.sign(round(b.x - a.x)), y: Math.sign(round(b.y - a.y)) })

/** The straight room from a corner to the next bend of a segment. */
function clearOf(bends: FlowRoute['bends'], segment: number, corner: FlowPoint, flat: boolean, room: number) {
  const c = flat ? corner.x : corner.y
  for (const b of bends ?? []) {
    if (b.segment !== segment) continue
    const [lo, hi] = [b.s - b.reach[0], b.e + b.reach[1]]
    room = Math.min(room, Math.max(0, lo - c, c - hi))
  }
  return room
}

/** SVG path data of a route, or of the stretch between two segment positions. */
export function flowPath(route: Pick<FlowRoute, 'points' | 'radii' | 'bends'>, from = 0, to = Infinity): string {
  const { points, radii } = route
  if (points.length < 2) return ''
  const last = points.length - 1
  const at = (t: number): FlowPoint => {
    const i = Math.min(last - 1, Math.floor(t))
    const a = points[i]
    const b = points[i + 1]
    return { x: mix(a.x, b.x, t - i), y: mix(a.y, b.y, t - i) }
  }
  const start = Math.max(0, from)
  const end = Math.min(last, to)
  if (end <= start) return ''
  const a = at(start)
  let d = `M ${f(a.x)} ${f(a.y)}`
  let here = a
  const go = (i: number, from: FlowPoint, to: FlowPoint) => {
    const bends = route.bends?.filter((b) => b.segment === i)
    return (bends?.length ? bendPoints(from, to, bends) : [to]).map((p) => ` L ${f(p.x)} ${f(p.y)}`).join('')
  }
  for (let i = Math.floor(start) + 1; i < end; i++) {
    const p = points[i]
    const q = points[i + 1]
    const stop = i + 1 > end ? at(end) : q
    const r = Math.min(radii[i - 1] ?? 0, len(here, p), len(p, stop))
    if (i + 2 <= end) {
      const z = points[i + 2]
      const flat = Math.abs(p.x - q.x) < Math.abs(p.y - q.y)
      const way = flat ? Math.sign(p.x - points[i - 1].x) : Math.sign(p.y - points[i - 1].y)
      if (way && way === (flat ? Math.sign(z.x - q.x) : Math.sign(z.y - q.y))) {
        const before = clearOf(route.bends, i - 1, p, flat, len(here, p))
        const behind = clearOf(route.bends, i + 1, q, flat, len(q, z) - (i + 2 < last ? radii[i + 1] : TIP))
        const jog = softJog(p, q, way, r, Math.min(radii[i] ?? 0, len(p, q) - r), before, behind)
        if (jog) {
          d += go(i - 1, here, jog.from) + jog.d
          here = jog.to
          i++
          continue
        }
      }
    }
    if (r < 0.1) { d += go(i - 1, here, p); here = p; continue }
    // More than its radius where the segment has room: next to the other corner, a bend and the arrowhead.
    const level = Math.abs(here.y - p.y) < 0.02
    const ease = (room: number) => Math.min(EASE * r, Math.max(r, room))
    const next = i + 1 < last ? radii[i] ?? 0 : Math.min(TIP, len(p, stop) / 2)
    const back = ease(clearOf(route.bends, i - 1, p, level, len(here, p)))
    const on = ease(clearOf(route.bends, i, p, !level, i + 1 < last ? (len(p, stop) + r - next) / 2 : len(p, stop) - next))
    const c = corner(p, unit(here, p), unit(p, stop), r, back, on)
    d += go(i - 1, here, c.from) + c.d
    here = c.to
  }
  const z = at(end)
  return d + go(Math.min(last - 1, Math.ceil(end) - 1), here, z)
}

/** Give a route `count` points without changing its line. Pairs go into its last segment. */
function pad(r: FlowRoute, count: number): Pick<FlowRoute, 'points' | 'radii' | 'shared'> {
  if (r.points.length >= count) return r
  const last = r.points.length - 2
  const more = count - r.points.length
  // The last segment is now two halves with the added points between them.
  const move = (t: number) =>
    t <= last ? t : t - last <= 0.5 ? last + (t - last) * 2 : last + more + (t - last) * 2 - 1
  const points = r.points.slice()
  const radii = r.radii.slice()
  const a = points[points.length - 2]
  const b = points[points.length - 1]
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  while (points.length < count) {
    points.splice(points.length - 1, 0, { ...m }, { ...m })
    radii.push(0, 0)
  }
  return { points, radii, shared: r.shared?.map(([a, b]) => [move(a), move(b)]) }
}

/**
 * The layout between `a` and `b` at `t` in 0…1. A connector's ends are mixed
 * exactly as its cards are, so they stay on the cards in every frame, and its
 * segments stay horizontal and vertical.
 */
export function mixLayouts(a: FlowLayout, b: FlowLayout, t: number): FlowLayout {
  if (t >= 1 || a === b || a.orientation !== b.orientation) return b
  const nodes: FlowLayout['nodes'] = {}
  for (const [id, to] of Object.entries(b.nodes)) {
    const from = a.nodes[id]
    nodes[id] = from ? mixRect(from, to, t) : to
  }
  const routes: FlowLayout['routes'] = {}
  for (const [id, to] of Object.entries(b.routes)) {
    const from = a.routes[id]
    if (!from || from.from !== to.from || from.to !== to.to) {
      // A new wire is drawn at its final shape, tied to cards that still move.
      routes[id] = follow(to, b, nodes)
      continue
    }
    const count = Math.max(from.points.length, to.points.length)
    const p = pad(from, count)
    const q = pad(to, count)
    routes[id] = {
      ...to,
      shared: q.shared,
      points: q.points.map((v, i) => ({ x: mix(p.points[i].x, v.x, t), y: mix(p.points[i].y, v.y, t) })),
      radii: q.radii.map((v, i) => mix(p.radii[i], v, t)),
    }
  }
  return { ...b, nodes, routes, bounds: mixRect(a.bounds, b.bounds, t) }
}

const mixRect = (a: FlowRect, b: FlowRect, t: number): FlowRect => ({
  x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t),
})

/** Keep a route's ends on cards that stand elsewhere than in `layout`. */
function follow(r: FlowRoute, layout: FlowLayout, rects: Record<string, FlowRect>): FlowRoute {
  const a0 = layout.nodes[r.from]
  const b0 = layout.nodes[r.to]
  const a1 = rects[r.from]
  const b1 = rects[r.to]
  if (!a0 || !b0 || !a1 || !b1) return r
  const flat = layout.orientation === 'horizontal'
  // The start sits on the far face, the end on the near one.
  const da = { x: a1.x - a0.x + (flat ? a1.w - a0.w : 0), y: a1.y - a0.y + (flat ? 0 : a1.h - a0.h) }
  const db = { x: b1.x - b0.x, y: b1.y - b0.y }
  if (!da.x && !da.y && !db.x && !db.y) return r
  let points = r.points.map((p) => ({ ...p }))
  let radii = r.radii
  const across = flat ? 'y' : 'x'
  if (points.length === 2 && Math.abs(da[across] - db[across]) > 0.02) {
    const m = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 }
    points = [points[0], { ...m }, { ...m }, points[1]]
    radii = [CORNER, CORNER]
  }
  const n = points.length
  points[0] = { x: points[0].x + da.x, y: points[0].y + da.y }
  points[n - 1] = { x: points[n - 1].x + db.x, y: points[n - 1].y + db.y }
  if (n > 2) {
    points[1][across] += da[across]
    points[n - 2][across] += db[across]
  }
  const out = { ...r, points, radii: radii.slice() }
  fitRadii(out)
  return out
}

/** Tie every connector to cards placed by the host, e.g. in its own animation. */
export function attachRoutes(layout: FlowLayout, rects: Record<string, FlowRect>): FlowLayout {
  const routes: FlowLayout['routes'] = {}
  for (const [id, r] of Object.entries(layout.routes)) routes[id] = follow(r, layout, rects)
  return { ...layout, nodes: { ...layout.nodes, ...rects }, routes }
}

/** The same picture at another place. */
export function shiftLayout(l: FlowLayout, dx: number, dy: number): FlowLayout {
  const move = <T extends FlowPoint>(p: T): T => ({ ...p, x: round(p.x + dx), y: round(p.y + dy) })
  return {
    ...l, bounds: move(l.bounds),
    nodes: Object.fromEntries(Object.entries(l.nodes).map(([id, r]) => [id, move(r)])),
    routes: Object.fromEntries(Object.entries(l.routes).map(([id, r]) => [id, { ...r, points: r.points.map(move) }])),
    cables: l.cables.map((c) => ({ ...c, anchor: move(c.anchor) })),
  }
}
