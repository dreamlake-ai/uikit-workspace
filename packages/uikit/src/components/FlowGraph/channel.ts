/**
 * Track assignment in the gap between two layers.
 *
 * Every wire that changes its place across the flow does so in one gap, on a
 * track of its own. All wires of a gap are looked at together: the order of the
 * tracks decides which wires cross, and two wires never share a line.
 */

/** One wire in one gap. `L` pins touch the layer before, `R` pins the one after. */
export interface Net {
  wire: number
  /** Wires with the same group stay on neighbouring tracks. */
  group: string
  gap: number
  a: { side: 'L' | 'R'; s: number }
  b: { side: 'L' | 'R'; s: number }
}
/** The tracks of one net: `f` from the start of the gap, and the run across. */
export interface Run { f: number; from: number; to: number }

interface Part {
  net: number
  group: string
  /** The group it came from, also after it left the ribbon in this gap. */
  home: string
  gap: number
  L: number[]
  R: number[]
  lo: number
  hi: number
  from: number
  to: number
  f: number
  /** Order inside a net that was cut in two. */
  step: number
}

/** Closer than this, two lines read as one. */
const NEAR = 3
const HARD = 10000

export function routeChannel(nets: Net[], trackGap: number): { runs: Run[][]; width: number } {
  const parts: Part[] = []
  nets.forEach((n, i) => {
    if (Math.abs(n.a.s - n.b.s) < 0.01 && n.a.side !== n.b.side) return
    parts.push(part(i, n.group, n.gap, n.a.side, n.a.s, n.b.side, n.b.s, 0))
  })
  // Every place where some wire crosses the gap's edge; a cut must avoid them.
  const pins = nets.flatMap((n) => [n.a.s, n.b.s])

  let order = arrange(parts)
  for (let guard = 0; guard < 60; guard++) {
    const pair = conflict(order)
    if (!pair) break
    // First take the shorter wire of the two out of its ribbon in this gap.
    const size = (p: Part) => parts.reduce((k, q) => k + Number(q.group === p.group), 0)
    const loose = pair.filter((p) => p.step === 0 && size(p) > 1).sort((a, b) => a.hi - a.lo - b.hi + b.lo)[0]
    if (loose) {
      loose.group = `${loose.group}/${loose.net}`
    } else {
      // Two wires that trade places: one of them changes track half-way.
      const cut = pair.find((p) => p.L.length === 1 && p.R.length === 1 && p.step === 0)
      if (!cut) break
      const mid = freePlace(pins, cut.lo, cut.hi)
      pins.push(mid)
      const n = nets[cut.net]
      parts.splice(parts.indexOf(cut), 1,
        part(cut.net, `${cut.group}/${cut.net}a`, n.gap, n.a.side, n.a.s, n.a.side === 'L' ? 'R' : 'L', mid, 1),
        part(cut.net, `${cut.group}/${cut.net}b`, n.gap, n.b.side === 'L' ? 'R' : 'L', mid, n.b.side, n.b.s, 2))
    }
    order = arrange(parts)
  }

  const width = place(order, trackGap)
  const runs: Run[][] = nets.map(() => [])
  for (const p of parts.slice().sort((a, b) => a.step - b.step)) {
    runs[p.net].push({ f: p.f, from: p.from, to: p.to })
  }
  return { runs, width }
}

function part(net: number, group: string, gap: number, sa: 'L' | 'R', a: number, sb: 'L' | 'R', b: number, step: number): Part {
  const L: number[] = []
  const R: number[] = []
  ;(sa === 'L' ? L : R).push(a)
  ;(sb === 'L' ? L : R).push(b)
  return { net, group, home: group.split('/')[0], gap, L, R, lo: Math.min(a, b), hi: Math.max(a, b), from: a, to: b, f: 0, step }
}

/** What it costs when `a` runs on a track before `b`. */
function cost(a: Part, b: Part): number {
  if (a.net === b.net) {
    const forward = a.L.includes(a.from)
    return (a.step < b.step) === forward ? 0 : HARD
  }
  if (a.hi < b.lo - NEAR || b.hi < a.lo - NEAR) return 0
  // A crossing inside a ribbon looks worse than one between ribbons.
  const one = a.home === b.home ? 6 : 1
  let c = 0
  // b's line from the left passes a's track; a's line to the right passes b's.
  for (const s of b.L) {
    if (s > a.lo && s < a.hi) c += one
    for (const r of a.R) if (Math.abs(r - s) < NEAR) c += HARD
  }
  for (const s of a.R) if (s > b.lo && s < b.hi) c += one
  return c
}

function arrange(parts: Part[]): Part[] {
  const groups = new Map<string, Part[]>()
  for (const p of parts) {
    const g = groups.get(p.group)
    if (g) g.push(p)
    else groups.set(p.group, [p])
  }
  const sorted = [...groups.values()].map((g) => linear(g, cost))
  return linear(sorted, (a, b) => {
    let c = 0
    for (const x of a) for (const y of b) c += cost(x, y)
    return c
  }).flat()
}

/** A sequence with a low sum of `before(a, b)` over all pairs. */
function linear<T>(items: T[], before: (a: T, b: T) => number): T[] {
  const n = items.length
  if (n < 2) return items.slice()
  const m = new Float64Array(n * n)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) m[i * n + j] = before(items[i], items[j])
  const net = new Float64Array(n)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) net[i] += Math.sign(m[i * n + j] - m[j * n + i])
  const seq = Array.from({ length: n }, (_, i) => i).sort((a, b) => net[a] - net[b] || a - b)
  // Take each item out and put it back at its cheapest place until nothing gains.
  for (let pass = 0, moved = true; moved && pass < 12; pass++) {
    moved = false
    for (let v = 0; v < n; v++) {
      const at = seq.indexOf(v)
      let c = 0
      let best = 0
      let to = at
      for (let j = at - 1; j >= 0; j--) {
        const o = seq[j]
        c += m[v * n + o] - m[o * n + v]
        if (c < best - 1e-9) { best = c; to = j }
      }
      c = 0
      for (let j = at + 1; j < n; j++) {
        const o = seq[j]
        c += m[o * n + v] - m[v * n + o]
        if (c < best - 1e-9) { best = c; to = j }
      }
      if (to !== at) { seq.splice(at, 1); seq.splice(to, 0, v); moved = true }
    }
  }
  return seq.map((i) => items[i])
}

function conflict(order: Part[]): [Part, Part] | null {
  for (let i = 0; i < order.length; i++) {
    for (let j = i + 1; j < order.length; j++) {
      if (cost(order[i], order[j]) >= HARD) return [order[i], order[j]]
    }
  }
  return null
}

function freePlace(pins: number[], lo: number, hi: number): number {
  const sorted = [...new Set([...pins.filter((p) => p > lo && p < hi), lo, hi])].sort((a, b) => a - b)
  let best = (lo + hi) / 2
  let room = -1
  for (let i = 0; i + 1 < sorted.length; i++) {
    const d = sorted[i + 1] - sorted[i]
    if (d > room) { room = d; best = (sorted[i] + sorted[i + 1]) / 2 }
  }
  return best
}

/** Give each run its place: the middle between as early and as late as possible. */
function place(order: Part[], trackGap: number): number {
  // Neighbours in the order with one group form a ribbon and move as one.
  const blocks: { parts: Part[]; at: number[]; w: number; f0: number; f1: number }[] = []
  for (const p of order) {
    const last = blocks[blocks.length - 1]
    if (last && last.parts[0].group === p.group) last.parts.push(p)
    else blocks.push({ parts: [p], at: [], w: 0, f0: 0, f1: 0 })
  }
  const meets = (a: Part, b: Part, air: number) => a.lo - air < b.hi && b.lo - air < a.hi
  for (const b of blocks) {
    b.parts.forEach((p, i) => {
      let f = 0
      for (let j = 0; j < i; j++) if (meets(b.parts[j], p, 1)) f = Math.max(f, b.at[j] + p.gap)
      b.at.push(f)
    })
    b.w = Math.max(...b.at)
  }
  const apart = (a: (typeof blocks)[0], b: (typeof blocks)[0]) => {
    let d = -Infinity
    a.parts.forEach((p, i) => b.parts.forEach((q, j) => {
      if (meets(p, q, 6)) d = Math.max(d, a.at[i] - b.at[j] + trackGap)
    }))
    return d
  }
  let width = 0
  const need: number[][] = blocks.map((b, j) => blocks.slice(0, j).map((a) => apart(a, b)))
  blocks.forEach((b, j) => {
    for (let i = 0; i < j; i++) b.f0 = Math.max(b.f0, blocks[i].f0 + need[j][i])
    width = Math.max(width, b.f0 + b.w)
  })
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    b.f1 = width - b.w
    for (let j = i + 1; j < blocks.length; j++) b.f1 = Math.min(b.f1, blocks[j].f1 - need[j][i])
  }
  for (const b of blocks) {
    const f = (b.f0 + b.f1) / 2
    b.parts.forEach((p, i) => { p.f = f + b.at[i] })
  }
  return width
}
