/** The shapes of a held bundle: the twisted rope between its clips, and the clips. */
import type { FlowRope } from './pinch'

/** Thickness of the rope at most: twice the widest wire at rest. A rope of thinner wires is thinner. */
export const ROPE = 3.1
/** One strand crosses the rope in this length. */
const LAY = 7
/** How far a strand leans on its way across. */
const LEAN = 3.6

const f = (v: number) => String(Math.round(v * 100) / 100)

/** The middle line of the rope. */
export const ropeLine = ({ flat, at, lo, hi }: FlowRope) =>
  flat ? `M ${f(lo)} ${f(at)} H ${f(hi)}` : `M ${f(at)} ${f(lo)} V ${f(hi)}`

/** The gaps between its strands: one S for each, all in one path. They keep their place on the
 *  drawing while an end of the rope moves, so the twist does not run under the hand. */
export function ropeTwist({ flat, at, lo, hi }: FlowRope): string {
  const h = ROPE / 2
  const p = (along: number, across: number) => (flat ? `${f(along)} ${f(at + across)}` : `${f(at + across)} ${f(along)}`)
  const on = (x: number, t: number) => x + LEAN * (t ** 3 - (1 - t) ** 3)
  let d = ''
  for (let x = Math.floor((lo - LEAN) / LAY + 1) * LAY; x < hi + LEAN; x += LAY) {
    // An S from one edge to the other. At the ends of the rope only a part of it is there.
    const s = x - LEAN < lo ? where(x, lo) : 0
    const e = x + LEAN > hi ? where(x, hi) : 1
    const spot = (a: number, b: number, c: number) => p(
      x + LEAN * (a * b * c - (1 - a) * (1 - b) * (1 - c)),
      h * (1 - 2 * (a * b * c + (1 - a) * b * c + a * (1 - b) * c + a * b * (1 - c))),
    )
    d += `M ${spot(s, s, s)} C ${spot(s, s, e)} ${spot(s, e, e)} ${spot(e, e, e)} `
  }
  return d.trim()

  /** The part of the S around `x` that comes before `goal`. */
  function where(x: number, goal: number) {
    let [a, b] = [0, 1]
    for (let i = 0; i < 12; i++) {
      const m = (a + b) / 2
      if (on(x, m) < goal) a = m
      else b = m
    }
    return (a + b) / 2
  }
}

export type FlowClipShape = 'dumbbell' | 'bar'

/** A clip around `(0, 0)` that reaches `half` to each side of the wires. */
export function clipPath(shape: FlowClipShape, half: number, flat: boolean): string {
  const turn = (x: number, y: number) => (flat ? `${f(x)} ${f(y)}` : `${f(y)} ${f(x)}`)
  // A mirrored drawing turns the other way.
  const arc = (r: number, large: 0 | 1, sweep: 0 | 1, x: number, y: number) => `A ${f(r)} ${f(r)} 0 ${large} ${flat ? sweep : 1 - sweep} ${turn(x, y)}`
  if (shape === 'bar') {
    const r = 1.75
    const y = half - r
    return `M ${turn(-r, -y)} ${arc(r, 0, 1, r, -y)} L ${turn(r, y)} ${arc(r, 0, 1, -r, y)} Z`
  }
  // Two blobs of radius R, a bar of half width w, and fillets of radius q that touch both.
  const [R, w, q] = [3, 0.9, 2]
  const c = half - R
  const down = Math.sqrt((R + q) ** 2 - (w + q) ** 2)
  const [tx, ty] = [((w + q) * R) / (R + q), (down * R) / (R + q)]
  const end = c - down
  return [
    `M ${turn(-tx, -c + ty)}`, arc(R, 1, 1, tx, -c + ty), arc(q, 0, 0, w, -end),
    `L ${turn(w, end)}`, arc(q, 0, 0, tx, c - ty), arc(R, 1, 1, -tx, c - ty), arc(q, 0, 0, -w, end),
    `L ${turn(-w, -end)}`, arc(q, 0, 0, -tx, -c + ty), 'Z',
  ].join(' ')
}
