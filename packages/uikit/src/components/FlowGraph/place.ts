/**
 * Coordinates across the flow. Brandes & Köpf: link each item to a median
 * neighbour so chains become straight blocks, pack the blocks from four
 * corners, and take the middle of the four results.
 */
import type { Item, Link } from './order'

type Gap = (a: Item, b: Item) => number

/** Place `rows` (sorted, `idx` set). Writes `item.s`. */
export function placeRows(rows: Item[][], gap: Gap) {
  const items = rows.flat()
  const id = new Map(items.map((it, i) => [it, i]))
  const n = items.length
  if (!n) return

  // A link that crosses a long wire's straight part must not bend that part.
  const blocked = new Set<number>()
  const key = (a: Item, b: Item) => id.get(a)! * n + id.get(b)!
  for (const row of rows) {
    const inner: [number, number, number][] = []
    const rest: [Item, Link][] = []
    for (const it of row) for (const l of it.down) {
      if (it.kind === 'lane' && l.item.kind === 'lane') inner.push([it.idx, l.item.idx, l.w])
      else rest.push([it, l])
    }
    for (const [it, l] of rest) {
      if (inner.some(([a, b]) => (a - it.idx) * (b - l.item.idx) < 0)) blocked.add(key(it, l.item))
    }
  }

  const results: Float64Array[] = []
  for (const down of [true, false]) {
    for (const mirror of [false, true]) {
      const xs = align(rows, id, n, blocked, key, gap, down, mirror)
      results.push(xs)
    }
  }
  // Bring the four to the narrowest one, each on the side it was packed to.
  const span = results.map((xs) => {
    let lo = Infinity
    let hi = -Infinity
    items.forEach((it, i) => { lo = Math.min(lo, xs[i] + it.lo); hi = Math.max(hi, xs[i] + it.hi) })
    return [lo, hi] as const
  })
  let slim = 0
  span.forEach(([lo, hi], i) => { if (hi - lo < span[slim][1] - span[slim][0]) slim = i })
  results.forEach((xs, i) => {
    const d = i % 2 === 0 ? span[slim][0] - span[i][0] : span[slim][1] - span[i][1]
    for (let k = 0; k < n; k++) xs[k] += d
  })
  items.forEach((it, i) => {
    const four = results.map((xs) => xs[i]).sort((a, b) => a - b)
    it.s = (four[1] + four[2]) / 2
  })
}

function align(
  rows: Item[][], id: Map<Item, number>, n: number,
  blocked: Set<number>, key: (a: Item, b: Item) => number,
  gap: Gap, down: boolean, mirror: boolean
): Float64Array {
  const sign = mirror ? -1 : 1
  const root = Int32Array.from({ length: n }, (_, i) => i)
  const next = Int32Array.from({ length: n }, (_, i) => i)
  const shift = new Float64Array(n)
  const at = (it: Item, size: number) => (mirror ? size - 1 - it.idx : it.idx)
  const seq = down ? rows : rows.slice().reverse()
  for (let r = 1; r < seq.length; r++) {
    const row = mirror ? seq[r].slice().reverse() : seq[r]
    const size = seq[r - 1].length
    let last = -1
    for (const v of row) {
      const links = (down ? v.up : v.down).slice().sort((a, b) => at(a.item, size) - at(b.item, size))
      if (!links.length) continue
      const m = (links.length - 1) / 2
      const vi = id.get(v)!
      for (const k of new Set([Math.floor(m), Math.ceil(m)])) {
        const l = links[k]
        const wi = id.get(l.item)!
        if (next[vi] !== vi || last >= at(l.item, size)) continue
        if (blocked.has(down ? key(l.item, v) : key(v, l.item))) continue
        next[wi] = vi
        root[vi] = root[wi]
        next[vi] = root[vi]
        shift[vi] = shift[wi] + sign * (l.other - l.own)
        last = at(l.item, size)
      }
    }
  }

  // Blocks as a graph: a block stands after every block before it in some row.
  const into: { from: number; d: number }[][] = Array.from({ length: n }, () => [])
  const out: { to: number; d: number }[][] = Array.from({ length: n }, () => [])
  for (const plain of rows) {
    const row = mirror ? plain.slice().reverse() : plain
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1]
      const b = row[i]
      const ai = id.get(a)!
      const bi = id.get(b)!
      const need = (mirror ? -a.lo : a.hi) + (mirror ? b.hi : -b.lo) + (mirror ? gap(b, a) : gap(a, b))
      const d = need + shift[ai] - shift[bi]
      into[root[bi]].push({ from: root[ai], d })
      out[root[ai]].push({ to: root[bi], d })
    }
  }
  const x = new Float64Array(n)
  const left = into.map((e) => e.length)
  const topo: number[] = []
  for (let i = 0; i < n; i++) if (root[i] === i && !left[i]) topo.push(i)
  for (let i = 0; i < topo.length; i++) {
    for (const e of out[topo[i]]) {
      x[e.to] = Math.max(x[e.to], x[topo[i]] + e.d)
      if (!--left[e.to]) topo.push(e.to)
    }
  }
  // Second pass: close the empty space towards the next block.
  for (let i = topo.length - 1; i >= 0; i--) {
    const v = topo[i]
    let room = Infinity
    for (const e of out[v]) room = Math.min(room, x[e.to] - e.d)
    if (Number.isFinite(room) && into[v].length) x[v] = Math.max(x[v], room)
  }
  const xs = new Float64Array(n)
  for (let i = 0; i < n; i++) xs[i] = sign * (x[root[i]] + shift[i])
  return xs
}

/** A jog shorter than this looks like a mistake. */
const KINK = 26

/**
 * Take out small jogs: move an item, or a straight chain of items, to where its
 * wires need fewer and shorter jogs, as far as its neighbours leave room.
 */
export function straightenRows(rows: Item[][], gap: Gap, reach = Infinity) {
  const links = (it: Item) => [...it.up, ...it.down]
  const price = (d: number) => {
    const a = Math.abs(d)
    return a < 0.01 ? 0 : a < KINK ? a + 60 : a
  }
  const off = (it: Item, l: Link) => l.item.s + l.other - it.s - l.own
  const all = rows.flat()
  for (let pass = 0; pass < 5; pass++) {
    let moved = false
    for (const start of pass % 2 ? all.slice().reverse() : all) {
      if (!start.up.length && !start.down.length) continue
      for (const chain of [false, true]) {
        const block = new Set([start])
        if (chain) {
          for (const it of block) for (const l of links(it)) if (Math.abs(off(it, l)) < 0.01) block.add(l.item)
          if (block.size === 1) break
        }
        let lo = -Infinity
        let hi = Infinity
        const outer: { d: number; w: number }[] = []
        for (const it of block) {
          const row = rows[it.layer + 1]
          const a = row[it.idx - 1]
          const b = row[it.idx + 1]
          if (a && !block.has(a)) lo = Math.max(lo, a.s + a.hi + gap(a, it) - it.lo - it.s)
          if (b && !block.has(b)) hi = Math.min(hi, b.s + b.lo - gap(it, b) - it.hi - it.s)
          for (const l of links(it)) if (!block.has(l.item)) outer.push({ d: off(it, l), w: l.w })
        }
        const total = (m: number) => outer.reduce((c, l) => c + l.w * price(l.d - m), 0)
        let best = 0
        let least = total(0) - 0.5
        for (const { d } of outer) {
          if (!d || d < lo || d > hi || Math.abs(d) > reach) continue
          const c = total(d)
          if (c < least || (c === least && Math.abs(d) < Math.abs(best))) { least = c; best = d }
        }
        if (!best) continue
        for (const it of block) it.s += best
        moved = true
      }
    }
    if (!moved) break
  }
}

/** Move the items of each row apart again, as little as possible, after `s` was changed. */
export function separateRows(rows: Item[][], gap: Gap, weight: (it: Item) => number) {
  for (const row of rows) {
    // Without the distances the task is: the nearest rising sequence.
    const blocks: { sum: number; w: number; n: number }[] = []
    const base: number[] = []
    row.forEach((it, i) => {
      const a = row[i - 1]
      base.push(a ? base[i - 1] + a.hi - it.lo + gap(a, it) : 0)
      const w = weight(it)
      blocks.push({ sum: (it.s - base[i]) * w, w, n: 1 })
      while (blocks.length > 1) {
        const y = blocks[blocks.length - 1]
        const x = blocks[blocks.length - 2]
        if (x.sum / x.w <= y.sum / y.w) break
        blocks.pop()
        x.sum += y.sum; x.w += y.w; x.n += y.n
      }
    })
    let i = 0
    for (const b of blocks) for (let k = 0; k < b.n; k++, i++) row[i].s = b.sum / b.w + base[i]
  }
}
