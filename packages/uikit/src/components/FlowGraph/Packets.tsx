import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** One packet about every so many px of wire, at most `MOST` on one wire. */
const EVERY = 96
const MOST = 6
/** px per second. */
const SPEED = 64
/** A packet appears and goes inside of this length, so it never pops. */
const FADE = 10

/** The corners of a path from `flowPath` with the way run so far and the direction there. */
export function trailOf(d: string): { x: number; y: number; at: number; turn: number }[] {
  const stops: { x: number; y: number; at: number; turn: number }[] = []
  let x = 0
  let y = 0
  let at = 0
  let turn = 0
  const run = (to: { x: number; y: number }) => {
    const length = Math.hypot(to.x - x, to.y - y)
    if (length > 0.01) {
      const angle = (Math.atan2(to.y - y, to.x - x) * 180) / Math.PI
      // The nearest way around, so that no packet spins.
      turn += ((((angle - turn) % 360) + 540) % 360) - 180
      // A corner without an arc turns on the spot.
      const last = stops[stops.length - 1]
      if (stops.length === 1) last.turn = turn
      else if (last.turn !== turn) stops.push({ ...last, turn })
      at += length
      stops.push({ ...to, at, turn })
    }
    x = to.x
    y = to.y
  }
  for (const [, op, rest] of d.matchAll(/([MLAHVC])([^MLAHVC]*)/g)) {
    const n = rest.trim().split(/[\s,]+/).map(Number)
    const to = op === 'H' ? { x: n[0], y } : op === 'V' ? { x, y: n[0] } : { x: n[n.length - 2], y: n[n.length - 1] }
    if (op === 'M') {
      stops.push({ ...to, at: 0, turn: 0 })
    } else if (op === 'A') {
      // A quarter of a circle. The next straight part says where it ends.
      at += (n[0] * Math.PI) / 2
      stops.push({ ...to, at, turn: turn + (n[4] ? 90 : -90) })
      turn += n[4] ? 90 : -90
    } else if (op === 'C') {
      // Short straight parts: a packet is longer than the steps between them.
      const [x0, y0] = [x, y]
      for (let k = 1; k <= 6; k++) {
        const [t, u] = [k / 6, 1 - k / 6]
        const on = (a: number, b: number, c: number, e: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * e
        run({ x: on(x0, n[0], n[2], n[4]), y: on(y0, n[1], n[3], n[5]) })
      }
    } else run(to)
    x = to.x
    y = to.y
  }
  return stops
}

/** What moves the packets of a wire to a new path, by their element. For a hand that moves the wire without a render. */
export const packetMovers = new WeakMap<Element, (d: string) => void>()

function framesOf(d: string): Keyframe[] {
  const trail = trailOf(d)
  const length = trail[trail.length - 1]?.at ?? 0
  const fade = Math.min(FADE, length / 3)
  const at = (s: number) => {
    const i = Math.max(1, trail.findIndex((p) => p.at >= s))
    const [a, b] = [trail[i - 1], trail[i]]
    const t = b.at > a.at ? (s - a.at) / (b.at - a.at) : 1
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, turn: a.turn + (b.turn - a.turn) * t, at: s }
  }
  const stops = [trail[0], at(fade), ...trail.filter((p) => p.at > fade && p.at < length - fade), at(length - fade), trail[trail.length - 1]]
  return stops.map((p) => ({
    transform: `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) rotate(${p.turn.toFixed(1)}deg)`,
    opacity: p.at > 0 && p.at < length ? 1 : 0,
    offset: p.at / length,
  }))
}

const useCommit = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * What runs along a wire in the state `running`: short strokes that travel from the source to
 * the target. Only `transform` and `opacity` change, so the compositor moves them alone: no
 * style, layout or paint while they run. (A moving dash pattern paints the wire in every frame.)
 * They are Web Animations and not CSS ones, because a CSS animation sends an `animationiteration`
 * event through the whole page each time it starts again.
 */
export const Packets = memo(function Packets({ id, d, color, width, late: isLate }: { id?: string; d: string; color: string; width: number; late?: boolean }) {
  // Only how it came in counts. Later renders must not hide what already runs.
  const [late] = useState(isLate)
  const box = useRef<SVGGElement>(null)
  const runs = useRef<Animation[]>([])
  const trail = trailOf(d)
  const length = trail[trail.length - 1]?.at ?? 0
  const count = length < 14 ? 0 : Math.max(1, Math.min(MOST, Math.round(length / EVERY)))
  useCommit(() => {
    const items = [...(box.current?.children ?? [])] as SVGPathElement[]
    if (!items.length || typeof items[0].animate !== 'function') return
    const frames = framesOf(d)
    const duration = (length / SPEED) * 1000
    // A wire that moves with its card keeps its packets where they are on it.
    const before = runs.current[0]?.effect?.getComputedTiming().progress ?? 0
    runs.current.forEach((run) => run.cancel())
    runs.current = items.map((el, i) => el.animate(frames, { duration, iterations: Infinity, iterationStart: (before + i / items.length) % 1 }))
    packetMovers.set(box.current!, (to) => {
      const next = framesOf(to)
      for (const run of runs.current) (run.effect as KeyframeEffect).setKeyframes(next)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, count])
  useEffect(() => () => runs.current.forEach((run) => run.cancel()), [])
  if (!count) return null
  return (
    <g ref={box} data-flow-packets={id} pointerEvents="none" stroke={color} strokeWidth={width} className={late ? 'flow-packets-late' : undefined}>
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d="M -4 0 H 4" opacity={0} />
      ))}
    </g>
  )
})
