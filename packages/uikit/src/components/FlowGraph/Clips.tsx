/**
 * The clips on the ribbons, and the hand that slides them. While a clip moves, its wires are
 * written to the page directly, in the same frame and without a render. React hears of the new
 * place once, when the hand lets go.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { flowPath } from './geometry'
import { packetMovers } from './Packets'
import { pinchLayout, type FlowClip, type FlowPinchOptions } from './pinch'
import { clipPath, ropeLine, ropeTwist, type FlowClipShape } from './rope'
import type { FlowLayout } from './types'

/** The hand has to go this far on the screen before a press is a drag. */
const SLOP = 3
/** px for one arrow key, and with Shift. */
const STEP = 8
const LEAP = 40
/** The spring that a clip settles with: it goes a little past its place, and back. */
const STIFF = 26
const DAMP = 0.42
/** The fastest throw, px per second. */
const THROW = 520

const useCommit = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const alongOf = (c: FlowClip) => (c.flat ? c.x : c.y)
const placeOf = (c: FlowClip, at: number) => (at - c.origin) * c.way
const shiftOf = (c: FlowClip) => `translate(${Math.round(c.x * 100) / 100} ${Math.round(c.y * 100) / 100})`

export interface ClipsProps {
  /** The `<g>` with the wires. */
  root: RefObject<SVGGElement | null>
  /** Without its bends. */
  plain: FlowLayout
  pinch: FlowPinchOptions
  clips: FlowClip[]
  colorOf: (clip: FlowClip) => string
  nameOf: (cable: string) => string
  shape: FlowClipShape
  still: boolean
  /** `null`: back to where it is by itself. */
  onPlace?: (key: string, place: number | null) => void
}

/** One clip at a time is on its way: in the hand, or settling. */
class Slide {
  key: string | null = null
  now: ClipsProps
  private at = 0
  private v = 0
  private goal: number | null = null
  private frame = 0
  private last = 0
  private moved = 0

  constructor(now: ClipsProps) { this.now = now }

  clipOf = (key: string) => this.now.clips.find((c) => c.key === key)

  /** Where the clip is at this moment, along its wires. */
  where(clip: FlowClip) { return this.key === clip.key ? this.at : alongOf(clip) }

  grab(clip: FlowClip) {
    if (this.key !== clip.key) this.finish()
    this.at = this.where(clip)
    this.key = clip.key
    this.v = 0
    this.goal = null
    this.moved = performance.now()
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  /** The clip is under the hand now. */
  follow(at: number) {
    const clip = this.key && this.clipOf(this.key)
    if (!clip) return
    const now = performance.now()
    const to = clamp(at, clip.min, clip.max)
    const dt = Math.max(1, now - this.moved) / 1000
    this.v = this.v * 0.6 + clamp((to - this.at) / dt, -THROW, THROW) * 0.4
    this.moved = now
    this.at = to
    // Once for each frame, however often the pointer reports.
    this.frame ||= requestAnimationFrame(() => { this.frame = 0; this.paint() })
  }

  /** The hand is off: tell the host the place, and settle there. */
  drop() {
    const clip = this.key && this.clipOf(this.key)
    if (!clip) return
    // A hand that rested before it let go does not throw.
    if (performance.now() - this.moved > 60) this.v = 0
    this.send(clip, this.at, placeOf(clip, this.at))
  }

  /** Go to `at` by itself. */
  send(clip: FlowClip, at: number, place: number | null) {
    if (this.key !== clip.key) this.grab(clip)
    this.goal = clamp(at, clip.min, clip.max)
    this.now.onPlace?.(clip.key, place === null ? null : Math.round(placeOf(clip, this.goal) * 10) / 10)
    if (this.now.still) return this.finish()
    cancelAnimationFrame(this.frame)
    this.last = 0
    this.frame = requestAnimationFrame(this.run)
  }

  /** A press that was no drag may have stopped the clip on its way. It goes on. */
  leave() {
    const clip = this.key && this.clipOf(this.key)
    if (!clip) return
    this.goal = alongOf(clip)
    if (this.now.still || Math.abs(this.at - this.goal) < 0.15) return this.finish()
    this.last = 0
    this.frame = requestAnimationFrame(this.run)
  }

  /** The key that asks for more adds to where the clip is going, not to where it is. */
  aim(clip: FlowClip) { return this.key === clip.key && this.goal !== null ? this.goal : this.where(clip) }

  private run = (now: number) => {
    const clip = this.key && this.clipOf(this.key)
    if (!clip || this.goal === null) return this.finish()
    let dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60
    this.last = now
    for (; dt > 0; dt -= 1 / 240) {
      const h = Math.min(dt, 1 / 240)
      this.v += (-STIFF * STIFF * (this.at - this.goal) - 2 * DAMP * STIFF * this.v) * h
      this.at += this.v * h
    }
    const held = clamp(this.at, clip.min, clip.max)
    if (held !== this.at) { this.at = held; this.v *= -0.3 }
    if (Math.abs(this.at - this.goal) < 0.15 && Math.abs(this.v) < 6) return this.finish()
    this.paint()
    this.frame = requestAnimationFrame(this.run)
  }

  finish() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    if (this.goal !== null) this.at = this.goal
    if (this.key) this.paint()
    this.key = null
    this.goal = null
  }

  destroy() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.key = null
  }

  /** The wires of the clip, for where it is now. The rest of the graph is not touched. */
  paint() {
    const { root, plain, pinch } = this.now
    const clip = this.key && this.clipOf(this.key)
    const box = root.current
    if (!clip || !box) return
    const cables = plain.cables.filter((c) => c.id === clip.cable)
    const { layout, clips, ropes } = pinchLayout({ ...plain, cables }, { ...pinch, places: { ...pinch.places, [clip.key]: Math.round(placeOf(clip, this.at) * 10) / 10 } })
    const ids = new Set(cables.flatMap((c) => c.edges))
    const paths = new Map([...ids].flatMap((id) => (layout.routes[id] ? [[id, flowPath(layout.routes[id])] as const] : [])))
    for (const el of box.querySelectorAll<SVGPathElement>('[data-flow-line]')) {
      const d = paths.get(el.dataset.flowLine!)
      if (d) el.setAttribute('d', d)
    }
    for (const el of box.querySelectorAll<SVGPathElement>('[data-flow-ground]')) {
      if (el.dataset.flowGround === clip.cable) el.setAttribute('d', [...paths.values()].join(' '))
    }
    for (const el of box.querySelectorAll<SVGPathElement>('[data-flow-rope]')) {
      const rope = ropes.find((r) => r.key === el.dataset.flowRope)
      if (rope) el.setAttribute('d', 'twist' in el.dataset ? ropeTwist(rope) : ropeLine(rope))
    }
    for (const el of box.querySelectorAll<SVGGElement>('[data-flow-packets]')) {
      const d = paths.get(el.dataset.flowPackets!)
      if (d) packetMovers.get(el)?.(d)
    }
    for (const el of box.querySelectorAll<SVGGElement>('[data-flow-clip-key]')) {
      const c = clips.find((c) => c.key === el.dataset.flowClipKey)
      if (c) el.setAttribute('transform', shiftOf(c))
    }
  }
}

export function Clips(props: ClipsProps) {
  const { clips, colorOf, nameOf, onPlace, shape } = props
  const slide = useMemo(() => new Slide(props), [])
  slide.now = props
  // A render while a clip moves has written the wires of its last known place. Before the paint, they go back.
  useCommit(() => { if (slide.key) slide.paint() })
  useEffect(() => () => slide.destroy(), [slide])
  // 100 px of the drawing. Its box on the screen gives the scale of every parent, also of an HTML one.
  const rule = useRef<SVGPathElement>(null)
  const press = useRef<{ id: number; from: number; at: number; dragging: boolean } | null>(null)

  const toDrawing = (e: PointerEvent, flat: boolean) => {
    const box = rule.current?.getBoundingClientRect()
    const scale = (box && (flat ? box.width : box.height) / 100) || 1
    return { at: ((flat ? e.clientX : e.clientY) - (box ? (flat ? box.left : box.top) : 0)) / scale, scale }
  }

  const down = (e: PointerEvent<SVGGElement>, clip: FlowClip) => {
    if (e.button !== 0 || press.current) return
    e.stopPropagation()
    const { at } = toDrawing(e, clip.flat)
    slide.grab(clip)
    press.current = { id: e.pointerId, from: at, at: slide.where(clip), dragging: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const move = (e: PointerEvent<SVGGElement>, clip: FlowClip) => {
    const p = press.current
    if (p?.id !== e.pointerId) return
    const { at, scale } = toDrawing(e, clip.flat)
    if (!p.dragging) {
      if (Math.abs(at - p.from) * scale < SLOP) return
      // It starts here, so that it does not jump by the slop.
      p.dragging = true
      p.from = at
      e.currentTarget.setAttribute('data-moving', '')
    }
    slide.follow(p.at + at - p.from)
  }
  const up = (e: PointerEvent<SVGGElement>) => {
    const p = press.current
    if (p?.id !== e.pointerId) return
    press.current = null
    e.currentTarget.removeAttribute('data-moving')
    if (p.dragging) slide.drop()
    else slide.leave()
  }
  const reset = (clip: FlowClip) => slide.send(clip, clip.origin + clip.way * clip.home, null)
  const key = (e: KeyboardEvent, clip: FlowClip) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (!by && e.key !== 'Home') return
    e.preventDefault()
    e.stopPropagation()
    if (!by) return reset(clip)
    slide.send(clip, slide.aim(clip) + by * (e.shiftKey ? LEAP : STEP), 0)
  }

  return (
    <>
      {onPlace && <path ref={rule} d="M 0 0 H 100 V 100" stroke="none" pointerEvents="none" />}
      {clips.map((c) => {
        const across = c.width / 2 + 2
        return (
          <g
            key={c.key} data-flow-clip={c.cable} data-flow-clip-key={c.key} transform={shiftOf(c)}
            {...(onPlace ? {
              className: `flow-clip ${c.flat ? 'flow-clip-x' : 'flow-clip-y'}`, 'data-canvas-ignore': '',
              role: 'slider', tabIndex: 0, 'aria-label': `Clip on ${nameOf(c.cable)}`, 'aria-orientation': c.flat ? 'horizontal' : 'vertical',
              'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(((alongOf(c) - c.min) / Math.max(1, c.max - c.min)) * 100),
              onPointerDown: (e) => down(e, c), onPointerMove: (e) => move(e, c), onPointerUp: up, onPointerCancel: up,
              onClick: (e) => e.stopPropagation(), onDoubleClick: (e) => { e.stopPropagation(); reset(c) },
              onKeyDown: (e) => key(e, c),
            } : { pointerEvents: 'none' })}
          >
            {onPlace && <path className="flow-clip-hit" d={c.flat ? `M 0 ${-across} V ${across}` : `M ${-across} 0 H ${across}`} />}
            {/* Solid, and above the wires: what crosses in the clip is not visible. */}
            <path className="flow-clip-body" d={clipPath(shape, c.width / 2 + (shape === 'bar' ? 4.5 : 7), c.flat)} fill={colorOf(c)} stroke="none" />
          </g>
        )
      })}
    </>
  )
}
