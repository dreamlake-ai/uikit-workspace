/**
 * FlowConnectors — the wires of a routed graph, without cards. It returns a
 * `<g>`: put it in an `<svg>` under your own cards, in the same coordinates.
 */
import {
  memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent,
} from 'react'
import { attachRoutes, flowPath } from './geometry'
import { DRAW_MS, FLOW_CSS, FLOW_STATES, WIRE_STYLE } from './states'
import { Clips } from './Clips'
import { Packets } from './Packets'
import { pinchLayout, type FlowPinchOptions, type FlowRope } from './pinch'
import { ROPE, ropeLine, ropeTwist, type FlowClipShape } from './rope'
import type { FlowCable, FlowLayout, FlowRoute, FlowState } from './types'
import { useStillMotion } from './useFlowTransition'

function useFlowStyles() {
  useEffect(() => {
    const id = 'uikit-flow-connectors'
    if (document.getElementById(id)) return
    const el = document.createElement('style')
    el.id = id
    el.textContent = FLOW_CSS
    document.head.appendChild(el)
  }, [])
}

export type FlowEmphasis = 'hot' | 'dim' | undefined

export interface FlowConnectorsProps {
  layout: FlowLayout
  /** State per edge id. Wins over the state in the layout; missing means idle. */
  states?: Record<string, FlowState | undefined>
  /** Bring a wire forward or push it back, e.g. for a selection. */
  emphasis?: (edgeId: string) => FlowEmphasis
  /** Colour of a `hot` wire. Default: the colour of its state. */
  hotColor?: (edgeId: string) => string | undefined
  /** The colour behind the graph. It separates wires where they cross. */
  surface?: string
  /** Draw new wires in from their source, take removed ones back, and sweep a new
   *  state along the wire. Default true. */
  animate?: boolean
  /** Distance between the arrowhead and the card, e.g. to clear a port dot. */
  endGap?: (edgeId: string) => number
  /** Value of `data-wire-id`. Default: the edge id; `undefined` leaves the attribute out. */
  dataId?: (edgeId: string) => string | undefined
  /** Clip the ribbons together, in place of the jacket around them. */
  pinch?: FlowPinchOptions
  /** Lets a person slide the clips along their wires. Keep the place, and give it back in `pinch.places`;
   *  `null` puts the clip back to where it is by itself. */
  onClipPlace?: (key: string, place: number | null) => void
  /** The form of a clip. Default: two round ends with a bar between them. */
  clipShape?: FlowClipShape
  /** Each wire of a ribbon covers a little of the one below it, so the ribbon can be tighter. */
  layered?: boolean
  onWireClick?: (edgeId: string, event: MouseEvent) => void
  /** Makes the ribbons buttons, e.g. to expand one. */
  onCableClick?: (cableId: string) => void
}

/** Closer than this, arrowheads would run into each other: one plug ends them all. */
const ARROW_ROOM = 8

interface End { x: number; y: number; dx: number; dy: number }

/** Renders again only when one of its props changes, so a host that pans by itself keeps them stable. */
export const FlowConnectors = memo(function FlowConnectors({
  layout: plain, pinch, layered = false, states, emphasis, hotColor, surface = 'var(--color-uikit-canvas-bg, var(--color-uikit-panel))',
  animate = true, endGap, dataId = (id) => id, onWireClick, onCableClick, onClipPlace, clipShape = 'dumbbell',
}: FlowConnectorsProps) {
  useFlowStyles()
  // Wires of the first picture are simply there; later ones draw in.
  const mounted = useRef(false)
  useEffect(() => { mounted.current = true }, [])

  const still = useStillMotion()
  const root = useRef<SVGGElement>(null)
  const { lines, tension, reach, rope, places } = pinch ?? {}
  const held = !!pinch
  const { layout, clips, ropes } = useMemo(
    () => (held ? pinchLayout(plain, { lines, tension, reach, rope, places }) : { layout: plain, clips: [], ropes: [] }),
    [plain, held, lines, tension, reach, rope, places]
  )
  const routes = useMemo(() => Object.values(layout.routes), [layout])
  const stateOf = (r: FlowRoute): FlowState => states?.[r.id] ?? r.state ?? 'idle'
  // One function for the life of the graph: a host may pass a new one each time.
  const press = useLatest(onWireClick)
  const pressCable = useLatest(onCableClick)
  const flat = layout.orientation === 'horizontal'
  const gone = useLeaving(layout, stateOf, animate)
  const plugs = useMemo(() => findPlugs(routes, flat), [routes, flat])
  const plugged = useMemo(() => new Set(plugs.flatMap((p) => p.ids)), [plugs])
  const shapes = useMemo(() => new Map(routes.map((r) => [r.id, { d: flowPath(r), box: boxOf(r) }])), [routes])

  const wire = (r: FlowRoute) => {
    const state = stateOf(r)
    const e = emphasis?.(r.id)
    return (
      <Wire
        key={`w:${r.id}`} id={r.id} tag={dataId(r.id)} d={shapes.get(r.id)!.d} state={state} emphasis={e}
        color={e === 'hot' ? hotColor?.(r.id) : undefined} surface={surface}
        box={shapes.get(r.id)!.box} end={markOf(r, endGap?.(r.id) ?? (plugged.has(r.id) ? 3 : 0), state)}
        arrow={!plugged.has(r.id)} enter={animate && mounted.current} animate={animate} still={still}
        onClick={onWireClick && press}
      />
    )
  }
  /** The rope covers the wires in it and shows what they have in common. */
  const ropesOf = (cable: string) => ropes.filter((r) => r.cable === cable).map((r) => {
    const all = new Set(r.edges.map((id) => stateOf(layout.routes[id])))
    const [first, ...more] = all
    const { moves, color } = WIRE_STYLE[more.length ? 'ok' : first]
    const hot = r.edges.find((id) => emphasis?.(id) === 'hot')
    const tone = moves ? WIRE_STYLE.ok.color : color
    return (
      <Rope
        key={`r:${r.key}`} rope={r} width={Math.min(ROPE, 2 * Math.max(...[...all].map((s) => WIRE_STYLE[s].width)))} surface={surface} enter={animate && mounted.current}
        color={hot !== undefined ? hotColor?.(hot) ?? `color-mix(in srgb, var(--color-uikit-ink) 78%, ${surface})`
          : r.edges.every((id) => emphasis?.(id) === 'dim') ? `color-mix(in srgb, ${tone} 38%, ${surface})` : tone}
      />
    )
  })
  const cabled = new Set(layout.cables.flatMap((c) => c.edges))
  // All wires are siblings: a wire that joins or leaves a cable stays the same element.
  const groups: { hot: boolean; el: React.ReactNode[] }[] = [
    ...layout.cables.map((c) => {
      const list = c.edges.map((id) => layout.routes[id]).filter(Boolean)
      // In a clip the wires share a few lanes. The one that counts lies on top.
      if (held) list.sort((a, b) => Number(emphasis?.(a.id) === 'hot') - Number(emphasis?.(b.id) === 'hot'))
      return {
        hot: list.some((r) => emphasis?.(r.id) === 'hot'),
        el: [<Ribbon key={`c:${c.id}`} cable={c} routes={list} surface={surface} bare={held} enter={animate && mounted.current} onClick={onCableClick && pressCable} />, ...list.flatMap((r) => [
          layered && <path key={`h:${r.id}`} data-flow-line={r.id} d={shapes.get(r.id)!.d} stroke={surface} strokeWidth={3.6} />, wire(r),
        ]), ...ropesOf(c.id)],
      }
    }),
    ...routes.filter((r) => !cabled.has(r.id)).map((r) => ({
      hot: emphasis?.(r.id) === 'hot',
      el: [<path key={`h:${r.id}`} data-flow-line={r.id} d={shapes.get(r.id)!.d} stroke={surface} strokeWidth={5} />, wire(r)],
    })),
  ]
  // A raised wire must not run under a dimmed one.
  groups.sort((a, b) => Number(a.hot) - Number(b.hot))
  return (
    <g ref={root} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {gone.map((w) => <LeavingWire key={`x:${w.route.id}`} {...w} layout={layout} surface={surface} />)}
      {groups.flatMap((g) => g.el)}
      {plugs.map((p) => {
        const set = new Set(p.ids.map((id) => stateOf(layout.routes[id])))
        const tone = set.size === 1 ? WIRE_STYLE[[...set][0]].color : WIRE_STYLE.ok.color
        // As tall as the wires that it ends, so each of them runs into it.
        const mid = (p.lo + p.hi) / 2
        const half = (p.hi - p.lo) / 2 + 4
        const at = (f: number, s: number) => (flat ? `${p.at + f} ${mid + s}` : `${mid + s} ${p.at + f}`)
        const line = `M ${at(-8, -half)} L ${at(-1, 0)} L ${at(-8, half)}`
        return (
          <Plug key={`p:${p.ids[0]}`} enter={animate && mounted.current}>
            <path d={`${line} L ${at(0, half)} L ${at(0, -half)} Z`} fill={surface} stroke={surface} strokeWidth={1} />
            <path data-flow-arrow="" d={line} stroke={tone} strokeWidth={1.5} />
          </Plug>
        )
      })}
      {/* Above all wires: what moves by itself must not split the lines into many layers. */}
      {!still && routes.map((r) => {
        const { moves, color, width } = WIRE_STYLE[stateOf(r)]
        const e = emphasis?.(r.id)
        return moves && e !== 'dim' && (
          <Packets key={r.id} id={r.id} d={shapes.get(r.id)!.d} color={(e === 'hot' && hotColor?.(r.id)) || color} width={width} late={animate && mounted.current} />
        )
      })}
      {held && (
        <Clips
          root={root} plain={plain} pinch={{ lines, tension, reach, rope, places }} clips={clips} shape={clipShape} still={still} onPlace={onClipPlace}
          nameOf={(id) => layout.cables.find((c) => c.id === id)?.name ?? 'cable'}
          colorOf={(c) => `color-mix(in srgb, var(--color-uikit-ink) ${c.edges.every((id) => emphasis?.(id) === 'dim') ? 34 : 78}%, ${surface})`}
        />
      )}
    </g>
  )
})

/** A function that never changes and calls the newest one it was given. */
function useLatest<A extends unknown[]>(fn: ((...args: A) => void) | undefined) {
  const latest = useRef(fn)
  latest.current = fn
  return useCallback((...args: A) => latest.current?.(...args), [])
}

interface Leaving { route: FlowRoute; state: FlowState; from: FlowLayout }

const useCommit = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Wires that the last layout had and this one has not, until they are off the screen. */
function useLeaving(layout: FlowLayout, stateOf: (r: FlowRoute) => FlowState, animate: boolean): Leaving[] {
  const still = useStillMotion()
  const [gone, setGone] = useState<Leaving[]>([])
  const last = useRef<{ layout: FlowLayout; states: Map<string, FlowState> } | null>(null)
  // Before the browser paints, so that no wire blinks.
  useCommit(() => {
    const before = last.current
    last.current = { layout, states: new Map(Object.values(layout.routes).map((r) => [r.id, stateOf(r)])) }
    if (!before || before.layout === layout) return
    const removed = animate && !still && before.layout.orientation === layout.orientation
      ? Object.values(before.layout.routes).filter((r) =>
        !layout.routes[r.id] && !layout.waiting?.has(r.id) && (layout.nodes[r.from] || layout.nodes[r.to]))
      : []
    const back = gone.some((w) => layout.routes[w.route.id])
    if (!removed.length && !back) return
    setGone((g) => [
      ...g.filter((w) => !layout.routes[w.route.id] && !removed.some((r) => r.id === w.route.id)),
      ...removed.map((route) => ({ route, state: before.states.get(route.id) ?? 'idle', from: before.layout })),
    ])
  })
  useEffect(() => {
    if (!gone.length) return
    const t = setTimeout(() => setGone((g) => g.filter((w) => !gone.includes(w))), DRAW_MS)
    return () => clearTimeout(t)
  }, [gone])
  return gone.filter((w) => !layout.routes[w.route.id])
}

/** A removed wire goes back to its source, or to its target when the source is gone too. */
function LeavingWire({ route, state, from, layout, surface }: Leaving & { layout: FlowLayout; surface: string }) {
  const mask = `flow${useId().replace(/[^\w-]/g, '')}`
  const cards: FlowLayout['nodes'] = {}
  for (const id of [route.from, route.to]) cards[id] = layout.nodes[id] ?? from.nodes[id]
  const r = attachRoutes({ ...from, routes: { [route.id]: route } }, cards).routes[route.id]
  const d = flowPath(r)
  const [x, y, w, h] = boxOf(r).split(' ')
  return (
    <g data-wire-leaving={route.id} pointerEvents="none">
      <mask id={mask} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
        <path
          className={layout.nodes[route.from] ? 'flow-wire-undraw' : 'flow-wire-undraw flow-wire-undraw-on'}
          d={d} pathLength={1} stroke="white" strokeWidth={16} strokeLinecap="butt"
        />
      </mask>
      <g mask={`url(#${mask})`}>
        <Line
          id={route.id} d={d} state={state} emphasis={undefined} surface={surface} box="" end=""
          arrow={false} enter={false} animate={false} still={false} mark={false}
        />
      </g>
    </g>
  )
}

/** The jacket of a ribbon: one wide stroke per wire, which together make a band. */
function Ribbon({ cable, routes, surface, bare, enter, onClick }: {
  cable: FlowCable
  routes: FlowRoute[]
  surface: string
  /** Without a visible jacket. It still takes the pointer. */
  bare: boolean
  enter: boolean
  onClick?: (id: string) => void
}) {
  const band = routes.flatMap((r) => (r.shared ?? []).map(([a, b]) => flowPath(r, a, b))).filter(Boolean).join(' ')
  const name = `${cable.name ?? 'Cable'}, ${cable.edges.length} connectors`
  const button = onClick && {
    role: 'button', tabIndex: 0, 'aria-label': name, 'aria-expanded': cable.expanded, 'data-node': '',
    onClick: (e: MouseEvent) => { e.stopPropagation(); onClick(cable.id) },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      onClick(cable.id)
    },
  }
  const [late] = useState(enter)
  const style = { '--flow-sleeve-on': `color-mix(in srgb, var(--color-uikit-ink) 17%, ${surface})` } as React.CSSProperties
  return (
    <g data-cable-id={cable.id}>
      <path data-flow-ground={cable.id} d={routes.map((r) => flowPath(r)).join(' ')} stroke={surface} strokeWidth={5} />
      <g className="flow-cable" style={style} {...button} pointerEvents={onClick ? 'stroke' : 'none'}>
        {onClick && <title>{name}</title>}
        <path
          className={late ? 'flow-sleeve flow-sleeve-in' : 'flow-sleeve'} d={band} strokeWidth={cable.gap + 4}
          stroke={bare ? 'transparent' : `color-mix(in srgb, var(--color-uikit-ink) 8%, ${surface})`}
        />
      </g>
    </g>
  )
}

/** The arrowhead that several wires share. It comes when new wires have arrived. */
function Plug({ enter, children }: { enter: boolean; children: React.ReactNode }) {
  const [late] = useState(enter)
  return <g className={late ? 'flow-packets-late' : undefined} pointerEvents="none">{children}</g>
}

/** A bundle between its clips: one solid line, cut into twisted strands. */
function Rope({ rope, width, color, surface, enter }: { rope: FlowRope; width: number; color: string; surface: string; enter: boolean }) {
  const [late] = useState(enter)
  const line = ropeLine(rope)
  return (
    <g className={late ? 'flow-sleeve-in' : undefined} pointerEvents="none" strokeLinecap="butt">
      <path data-flow-rope={rope.key} d={line} stroke={surface} strokeWidth={width + 2} />
      <path data-flow-rope={rope.key} d={line} stroke={color} strokeWidth={width} />
      <path data-flow-rope={rope.key} data-twist="" d={ropeTwist(rope)} stroke={surface} strokeWidth={width * 0.26} />
    </g>
  )
}

interface WireProps {
  id: string
  tag?: string
  d: string
  state: FlowState
  emphasis: FlowEmphasis
  color?: string
  surface: string
  box: string
  /** The path of the mark at the end. */
  end: string
  arrow: boolean
  enter: boolean
  animate: boolean
  still: boolean
  onClick?: (id: string, event: MouseEvent) => void
}

const Wire = memo(function Wire(p: WireProps) {
  const mask = `flow${useId().replace(/[^\w-]/g, '')}`
  const [now, setNow] = useState(p.state)
  // `null` while a new wire draws itself in, the old state while a new one runs along it.
  const [old, setOld] = useState<FlowState | null | undefined>(p.enter ? null : undefined)
  if (now !== p.state) {
    setNow(p.state)
    if (p.animate) setOld(now)
  }
  const sweeping = old !== undefined
  // A timer, not `animationend`: that never comes when the host hides the graph.
  useEffect(() => {
    if (!sweeping) return
    const t = setTimeout(() => setOld(undefined), DRAW_MS + 40)
    return () => clearTimeout(t)
  }, [sweeping, p.state])
  const [x, y, w, h] = p.box.split(' ')
  return (
    <g data-wire-id={p.tag} data-wire-state={p.state}>
      {p.onClick && (
        <path
          data-node="" data-flow-line={p.id} d={p.d} stroke="transparent" strokeWidth={9} pointerEvents="stroke" style={{ cursor: 'pointer' }}
          onClick={(e) => { e.stopPropagation(); p.onClick!(p.id, e) }}
        />
      )}
      <g pointerEvents="none">
        {sweeping && old && <Line {...p} state={old} mark={false} />}
        {sweeping && (
          <mask id={mask} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
            <path
              className="flow-wire-draw" data-flow-line={p.id} d={p.d} pathLength={1} stroke="white" strokeWidth={16} strokeLinecap="butt"
            />
          </mask>
        )}
        {/* The old line goes away under the new one. */}
        <g mask={sweeping ? `url(#${mask})` : undefined}>
          {sweeping && old && <path data-flow-line={p.id} d={p.d} stroke={p.surface} strokeWidth={3.4} />}
          <Line {...p} state={p.state} mark={!sweeping} />
        </g>
      </g>
    </g>
  )
})

function Line({ id, d, state, emphasis, color, surface, end, arrow, mark, still }: WireProps & { mark: boolean }) {
  const s = WIRE_STYLE[state]
  const tone = color ?? s.color
  const stroke = emphasis === 'dim' ? `color-mix(in srgb, ${tone} 38%, ${surface})` : tone
  const width = s.width + (emphasis === 'hot' ? 0.6 : 0)
  return (
    <>
      {s.track && <path data-flow-line={id} d={d} stroke={`color-mix(in srgb, ${tone} 32%, ${surface})`} strokeWidth={width} />}
      {(!s.moves || still || emphasis === 'dim') && <path data-flow-line={id} d={d} stroke={stroke} strokeWidth={width} strokeDasharray={s.dash} />}
      {mark && (s.end !== 'arrow' || arrow) && (
        <path className="flow-mark" d={end} stroke={stroke} strokeWidth={s.end === 'arrow' ? Math.max(1.4, width - 0.3) : 1.8} />
      )}
    </>
  )
}

function head({ x, y, dx, dy }: End): string {
  const a = `${x - dx * 6 - dy * 4} ${y - dy * 6 - dx * 4}`
  const b = `${x - dx * 6 + dy * 4} ${y - dy * 6 + dx * 4}`
  return `M ${a} L ${x} ${y} L ${b}`
}

function cross({ x, y, dx, dy }: End): string {
  const cx = x - dx * 9
  const cy = y - dy * 9
  return `M ${cx - 3} ${cy - 3} L ${cx + 3} ${cy + 3} M ${cx - 3} ${cy + 3} L ${cx + 3} ${cy - 3}`
}

/** Two bars across the wire. */
function pause({ x, y, dx, dy }: End): string {
  return [7, 11].map((d) => `M ${x - dx * d - dy * 4} ${y - dy * d - dx * 4} L ${x - dx * d + dy * 4} ${y - dy * d + dx * 4}`).join(' ')
}

const MARKS = { arrow: head, cross, pause }

/** One string, so that `memo` can compare it. */
const markOf = (r: FlowRoute, gap: number, state: FlowState) => MARKS[WIRE_STYLE[state].end](endOf(r, gap))

function endOf(r: FlowRoute, gap: number): End {
  const n = r.points.length - 1
  const b = r.points[n]
  let a = r.points[n - 1]
  for (let i = n - 1; i > 0 && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 0.02; i--) a = r.points[i - 1]
  const dx = Math.sign(Math.round((b.x - a.x) * 50))
  const dy = dx ? 0 : Math.sign(Math.round((b.y - a.y) * 50))
  return { x: b.x - dx * (gap + 1), y: b.y - dy * (gap + 1), dx, dy }
}

/** The area of a wire with room for its marks, as one string so that `memo` can compare it. */
function boxOf(r: FlowRoute): string {
  const xs = r.points.map((p) => p.x)
  const ys = r.points.map((p) => p.y)
  const x = Math.min(...xs) - 20
  const y = Math.min(...ys) - 20
  return `${x} ${y} ${Math.max(...xs) + 20 - x} ${Math.max(...ys) + 20 - y}`
}

/** Wire ends that stand too close together on one card for an arrowhead each. They share one. */
function findPlugs(routes: FlowRoute[], flat: boolean) {
  const faces = new Map<string, { id: string; at: number; s: number }[]>()
  for (const r of routes) {
    const e = r.points[r.points.length - 1]
    const list = faces.get(r.to) ?? []
    list.push({ id: r.id, at: flat ? e.x : e.y, s: flat ? e.y : e.x })
    faces.set(r.to, list)
  }
  const plugs: { ids: string[]; at: number; lo: number; hi: number }[] = []
  for (const list of faces.values()) {
    list.sort((a, b) => a.s - b.s)
    let run = [list[0]]
    for (let i = 1; i <= list.length; i++) {
      if (i < list.length && list[i].s - list[i - 1].s < ARROW_ROOM) { run.push(list[i]); continue }
      if (run.length > 1) plugs.push({ ids: run.map((e) => e.id), at: run[0].at, lo: run[0].s, hi: run[run.length - 1].s })
      run = [list[i]]
    }
  }
  return plugs
}

/** A short wire in one state, for legends. */
export function FlowSample({ state, width = 46 }: { state: FlowState; width?: number }) {
  const still = useStillMotion()
  const { moves, color, width: thick } = WIRE_STYLE[state]
  const d = `M 2 6 H ${width - 2}`
  return (
    <svg width={width} height="12" viewBox={`0 0 ${width} 12`} fill="none" strokeLinecap="round" aria-hidden>
      <Line
        id={state} d={d} state={state} emphasis={undefined} surface="var(--color-uikit-canvas-bg)" box=""
        end={MARKS[WIRE_STYLE[state].end]({ x: width - 2, y: 6, dx: 1, dy: 0 })} arrow enter={false} animate={false} still={still} mark
      />
      {moves && !still && <Packets d={d} color={color} width={thick} />}
    </svg>
  )
}

/** One sample wire per state, with its name. */
export function FlowLegend({ states = FLOW_STATES, className }: { states?: FlowState[]; className?: string }) {
  useFlowStyles()
  return (
    <ul className={className} style={{
      display: 'flex', flexWrap: 'wrap', gap: '6px 20px', margin: 0, padding: 0, listStyle: 'none',
      fontFamily: 'var(--font-uikit-mono)', fontSize: 11, color: 'var(--color-uikit-muted)',
    }}>
      {states.map((state) => (
        <li key={state} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, margin: 0 }}>
          <FlowSample state={state} />
          {WIRE_STYLE[state].label}
        </li>
      ))}
    </ul>
  )
}
