/** Layer assignment and crossing reduction. Pure; indexes, not ids. */

export interface Item {
  layer: number
  kind: 'card' | 'lane' | 'turn'
  /** Card index, or -1. */
  node: number
  /** Wire indexes through a lane, in wire order. */
  wires: number[]
  /** Position in its row. */
  idx: number
  /** Extent across the flow, from the anchor. */
  lo: number
  hi: number
  /** Anchor place across the flow. */
  s: number
  /** Where it was in the previous layout. */
  prev?: number
  /** Linked items in the row before / after, with wire counts. */
  up: Link[]
  down: Link[]
}
export interface Link { item: Item; w: number; own: number; other: number }

export function layerGraph(
  n: number,
  edges: { from: number; to: number }[],
  opts: { band?: number[]; cap?: number; previous?: (number | undefined)[] }
): { layer: number[]; back: boolean[] } {
  const band = opts.band ?? new Array<number>(n).fill(0)
  const cap = Math.max(1, opts.cap ?? Infinity)
  const prev = opts.previous ?? []
  const out: number[][] = Array.from({ length: n }, () => [])
  const incoming = new Array<number>(n).fill(0)
  edges.forEach((e, i) => { out[e.from].push(i); incoming[e.to]++ })

  const fixed = edges.map((e) => e.from === e.to || band[e.from] > band[e.to])
  const back = openCycles(n, edges, out, incoming, fixed, prev)

  const succ: number[][] = Array.from({ length: n }, () => [])
  const pred: number[][] = Array.from({ length: n }, () => [])
  edges.forEach((e, i) => { if (!back[i]) { succ[e.from].push(e.to); pred[e.to].push(e.from) } })

  const left = pred.map((p) => p.length)
  const topo: number[] = []
  for (let i = 0; i < n; i++) if (!left[i]) topo.push(i)
  for (let i = 0; i < topo.length; i++) for (const v of succ[topo[i]]) if (!--left[v]) topo.push(v)

  const layer = new Array<number>(n).fill(0)
  const count = new Map<number, number>()
  const put = (v: number, l: number) => { layer[v] = l; count.set(l, (count.get(l) ?? 0) + 1) }
  const range = new Map<number, [number, number]>()
  let base = -Infinity
  for (const b of [...new Set(band)].sort((x, y) => x - y)) {
    let last = base
    for (const v of topo) {
      if (band[v] !== b) continue
      let l = Math.max(base, prev[v] ?? -Infinity)
      for (const p of pred[v]) l = Math.max(l, layer[p] + 1)
      if (l === -Infinity) {
        // A new card that only feeds others stands directly before them.
        l = prev.length ? Math.min(...succ[v].map((t) => prev[t] ?? Infinity)) - 1 : 0
        if (!Number.isFinite(l)) l = 0
      }
      if (prev[v] === undefined) while ((count.get(l) ?? 0) >= cap) l++
      put(v, l)
      last = Math.max(last, l)
    }
    range.set(b, [base, last])
    base = last + 1
  }

  // Pull a card with more consumers than inputs towards them: short edges.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = topo.length - 1; i >= 0; i--) {
      const v = topo[i]
      if (prev[v] !== undefined || !succ[v].length || pred[v].length >= succ[v].length) continue
      let l = Math.min(range.get(band[v])![1], ...succ[v].map((t) => layer[t] - 1))
      while (l > layer[v] && (count.get(l) ?? 0) >= cap) l--
      if (l > layer[v]) { count.set(layer[v], count.get(layer[v])! - 1); put(v, l) }
    }
  }
  const used = [...new Set(layer)].sort((a, b) => a - b)
  const rank = new Map(used.map((l, i) => [l, i]))
  return { layer: layer.map((l) => rank.get(l)!), back }
}

/** Choose few edges to run backward so that no cycle is left. */
function openCycles(
  n: number, edges: { from: number; to: number }[], out: number[][], incoming: number[],
  fixed: boolean[], prev: (number | undefined)[]
): boolean[] {
  const byPlace = Array.from({ length: n }, (_, i) => i).sort((a, b) => (prev[a] ?? 1e9) - (prev[b] ?? 1e9) || a - b)
  // An edge to a card that is still open in the walk closes a cycle.
  const walked = fixed.slice()
  const mark = new Uint8Array(n)
  const done: number[] = []
  for (const start of [...byPlace.filter((i) => !incoming[i]), ...byPlace]) {
    if (mark[start]) continue
    const stack: [number, number][] = [[start, 0]]
    mark[start] = 1
    while (stack.length) {
      const top = stack[stack.length - 1]
      const e = out[top[0]][top[1]++]
      if (e === undefined) { mark[top[0]] = 2; done.push(top[0]); stack.pop(); continue }
      if (fixed[e]) continue
      const to = edges[e].to
      if (mark[to] === 1) walked[e] = true
      else if (!mark[to]) { mark[to] = 1; stack.push([to, 0]) }
    }
  }
  if (!walked.some((b, i) => b && !fixed[i])) return walked

  // Groups of cards that reach each other. Only edges inside one can be in a cycle.
  const into: number[][] = Array.from({ length: n }, () => [])
  edges.forEach((e, i) => { if (!fixed[i]) into[e.to].push(e.from) })
  const loop = new Int32Array(n).fill(-1)
  for (const start of done.reverse()) {
    if (loop[start] >= 0) continue
    const stack = [start]
    while (stack.length) {
      const v = stack.pop()!
      if (loop[v] >= 0) continue
      loop[v] = start
      stack.push(...into[v])
    }
  }
  // The other guess: cards are declared in the order of the work.
  const place = new Int32Array(n)
  byPlace.forEach((v, i) => { place[v] = i })
  const declared = edges.map((e, i) => fixed[i] || (loop[e.from] === loop[e.to] && place[e.to] < place[e.from]))
  const reaches = (from: number, to: number, back: boolean[]) => {
    const seen = new Uint8Array(n)
    const stack = [from]
    while (stack.length) {
      const v = stack.pop()!
      if (v === to) return true
      if (seen[v]) continue
      seen[v] = 1
      for (const e of out[v]) if (!back[e]) stack.push(edges[e].to)
    }
    return false
  }
  let best = walked
  let least = Infinity
  for (const back of [declared, walked]) {
    edges.forEach((e, i) => {
      if (back[i] && !fixed[i] && !reaches(e.to, e.from, back)) back[i] = false
    })
    const c = back.filter(Boolean).length
    if (c < least) { least = c; best = back }
  }
  return best
}

function crossingsBelow(row: Item[], size: number): number {
  const tree = new Float64Array(size + 1)
  let total = 0
  let sum = 0
  for (const item of row) {
    for (const l of item.down) {
      let less = 0
      for (let i = l.item.idx + 1; i > 0; i -= i & -i) less += tree[i]
      total += l.w * (sum - less)
    }
    for (const l of item.down) {
      for (let i = l.item.idx + 1; i <= size; i += i & -i) tree[i] += l.w
      sum += l.w
    }
  }
  return total
}

const countAll = (rows: Item[][]) => {
  let total = 0
  for (let r = 0; r + 1 < rows.length; r++) total += crossingsBelow(rows[r], rows[r + 1].length)
  return total
}

/** Crossings between the links of two items when `a` stands before `b`. */
function pairCost(a: Link[], b: Link[]): number {
  let c = 0
  for (const x of a) for (const y of b) if (x.item.idx > y.item.idx) c += x.w * y.w
  return c
}

const index = (row: Item[]) => row.forEach((it, i) => { it.idx = i })

function transpose(rows: Item[][], may: (a: Item, b: Item) => boolean) {
  for (let again = true, guard = 0; again && guard < 8; guard++) {
    again = false
    for (const row of rows) {
      for (let i = 0; i + 1 < row.length; i++) {
        const a = row[i]
        const b = row[i + 1]
        if (!may(a, b)) continue
        const gain = pairCost(a.up, b.up) + pairCost(a.down, b.down) - pairCost(b.up, a.up) - pairCost(b.down, a.down)
        if (gain > 0) {
          row[i] = b; row[i + 1] = a; b.idx = i; a.idx = i + 1
          again = true
        }
      }
    }
  }
}

function centre(links: Link[], mean: boolean): number {
  if (!links.length) return -1
  if (mean || links.length < 3) {
    let s = 0
    let w = 0
    for (const l of links) { s += l.item.idx * l.w; w += l.w }
    return s / w
  }
  const v = links.map((l) => l.item.idx).sort((a, b) => a - b)
  const m = v.length >> 1
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

/** Reorder the rows in place so that few links cross. */
export function orderRows(rows: Item[][]) {
  const old = rows.some((row) => row.some((it) => it.prev !== undefined))
  if (old) return insertNew(rows)
  rows.forEach(index)
  const save = () => rows.map((row) => row.slice())
  let best = save()
  let bestCost = Infinity
  const consider = () => {
    const c = countAll(rows)
    if (c < bestCost) { bestCost = c; best = save(); return true }
    return false
  }
  transpose(rows, () => true)
  consider()
  let idle = 0
  for (let sweep = 0; sweep < 24 && idle < 6 && bestCost > 0; sweep++) {
    const down = sweep % 2 === 0
    const mean = sweep % 4 > 1
    for (let i = 1; i < rows.length; i++) {
      const r = down ? i : rows.length - 1 - i
      const row = rows[r]
      const key = new Map(row.map((it) => [it, centre(down ? it.up : it.down, mean)]))
      const free = row.filter((it) => key.get(it)! >= 0).sort((a, b) =>
        key.get(a)! - key.get(b)! || (sweep % 8 > 3 ? b.idx - a.idx : a.idx - b.idx))
      let k = 0
      rows[r] = row.map((it) => (key.get(it)! >= 0 ? free[k++] : it))
      index(rows[r])
    }
    transpose(rows, () => true)
    idle = consider() ? 0 : idle + 1
  }
  rows.forEach((_, r) => { rows[r] = best[r]; index(rows[r]) })
}

/** What was on screen keeps its order; every new item takes its cheapest place. */
function insertNew(rows: Item[][]) {
  const fresh: Item[] = []
  const placed = new Set<Item>()
  rows.forEach((row, r) => {
    fresh.push(...row.filter((it) => it.prev === undefined))
    rows[r] = row.filter((it) => it.prev !== undefined).sort((a, b) => a.prev! - b.prev!)
    rows[r].forEach((it) => placed.add(it))
    index(rows[r])
  })
  const rowOf = new Map<Item, number>()
  const waiting = new Set(fresh)
  const near = (it: Item) => [...it.up, ...it.down].filter((l) => placed.has(l.item))
  while (waiting.size) {
    // The item with the most placed neighbours goes first.
    let pick: Item | undefined
    let score = -1
    for (const it of waiting) {
      const n = near(it).length
      if (n > score) { score = n; pick = it }
    }
    const it = pick!
    waiting.delete(it)
    const r = it.layer + 1
    const row = rows[r]
    const up = it.up.filter((l) => placed.has(l.item))
    const down = it.down.filter((l) => placed.has(l.item))
    // Cost of standing at position p: crossings with everything before and after.
    let cost = 0
    const upOf = row.map((o) => o.up.filter((l) => placed.has(l.item)))
    const downOf = row.map((o) => o.down.filter((l) => placed.has(l.item)))
    row.forEach((_, i) => { cost += pairCost(up, upOf[i]) + pairCost(down, downOf[i]) })
    const costs = [cost]
    row.forEach((_, i) => {
      cost += pairCost(upOf[i], up) + pairCost(downOf[i], down) - pairCost(up, upOf[i]) - pairCost(down, downOf[i])
      costs.push(cost)
    })
    const least = Math.min(...costs)
    // Among the cheapest slots, prefer input order within this layer.
    // Passing an earlier card removes an inversion, passing a later one adds one.
    let inversions = 0 // relative to slot zero
    let fewest = Infinity
    // Break remaining ties by proximity to the linked cards on screen.
    const links = [...up, ...down].filter((l) => l.item.prev !== undefined)
    const want = links.length ? links.reduce((s, l) => s + l.item.prev!, 0) / links.length : Infinity
    let at = -1
    let far = Infinity
    costs.forEach((c, p) => {
      const passed = row[p - 1]
      if (it.node >= 0 && passed?.node >= 0) inversions += Math.sign(passed.node - it.node)
      if (c > least || inversions > fewest) return
      const before = passed?.prev
      const after = row[p]?.prev
      const d = before !== undefined && before > want ? before - want
        : after !== undefined && after <= want ? want - after + 0.5 : 0
      if (inversions < fewest || d <= far) { fewest = inversions; far = d; at = p }
    })
    row.splice(at, 0, it)
    placed.add(it)
    index(row)
    rowOf.set(it, r)
  }
  const isNew = new Set(fresh)
  transpose(rows, (a, b) => isNew.has(a) || isNew.has(b))
}
