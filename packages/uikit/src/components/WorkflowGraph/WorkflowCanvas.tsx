/**
 * WorkflowCanvas — the Workflow v2 stage-hub canvas, in PipelineGraph's
 * visual language: beige dot-grid plane, 156×72 status-tinted node cards,
 * orthogonal rounded edges that run around cards, connector tag pills,
 * pan / zoom, and a draggable glass legend.
 *
 * STAGES ARE HUBS. Members fan out from their stage node and work converges
 * into the next stage node:
 *  - an intra-stage data edge draws directly member → member;
 *  - a CROSS-stage data edge routes THROUGH the downstream stage node —
 *    rendered as two segments: source member → stage (convergence) and
 *    stage → target member (fan-out);
 *  - source members (no incoming edges) get a dispatch fan from their own
 *    stage node;
 *  - a plain stage → stage spine edge appears only where no member path
 *    connects consecutive stages (e.g. an empty stage).
 *
 * Two orientations: 'vertical' (root stage at top, flow top→bottom) and
 * 'horizontal' (root at left, flow left→right). One card style for all
 * nodes. Run overlay via statusByNodeId / agentsByNodeId.
 *
 * Layout and routing come from the FlowGraph engine: it places all cards and
 * routes all connectors of the graph together, and runs connectors that travel
 * together as one ribbon. Drags are applied on top (`moveCards`, `bendRoutes`),
 * and `useFlowTransition` moves cards and connectors in one motion.
 */
import {
  useCallback, useEffect, useMemo, useRef, useState,
  type PointerEvent as ReactPointerEvent, type ReactNode,
} from 'react'
import { cn } from '../../lib/utils'
import { bendOf, bendRoutes, moveCards } from '../FlowGraph/detour'
import { FlowConnectors, FlowSample, type FlowEmphasis } from '../FlowGraph/FlowConnectors'
import { WIRE_STYLE } from '../FlowGraph/states'
import type { CableMode, FlowLayout, FlowState } from '../FlowGraph/types'
import { SETTLE_MS, useFlowLayout } from '../FlowGraph/useFlowLayout'
import { useFlowTransition, useStillMotion } from '../FlowGraph/useFlowTransition'
import { clipPosition, clipRoute } from './cableClips'
import { CableClipHandle, CableClipTools } from './CableClipTools'
import type { WorkflowCableClip } from './spec'
import {
  layoutWorkflow, memberKey, portAnchor, roundedPath, stageKey,
  type WfOrientation, type WfRect, type WfLayoutOverrides,
} from './layout'
import { placePills, pointOn, runAt, type Pill } from './pills'
import {
  nodeInputs, nodeOutputs, outputPortColor,
  type AgentInstance, type WorkflowNodeRunStateValue, type WorkflowSpec,
} from './spec'
import { WF_KIND_ICON, WF_STATE_COLOR } from './nodes/chrome'
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip'
import { Tabs } from '../Tabs'
import { StageNode } from './nodes/StageNode'
import {
  AgentInstanceCard, ComputeNodeCard, ControlNodeCard, NodeKindIcon, SamplerNodeCard, UdaNodeCard,
  type DispatchMeta,
} from './nodes/MemberCards'

export interface WorkflowCanvasProps {
  spec: WorkflowSpec
  onClipsChange?: (clips: WorkflowCableClip[]) => void
  /** Initial (or host-persisted) orientation; the built-in switcher updates it. */
  orientation?: WfOrientation
  /** Notified when the built-in orientation switcher is used. */
  onOrientationChange?: (o: WfOrientation) => void
  /** Run overlay: per-node run states (absent = plain blueprint). */
  statusByNodeId?: Record<string, WorkflowNodeRunStateValue>
  /** Run overlay: agent instances fanned under their uda node. */
  agentsByNodeId?: Record<string, AgentInstance[]>
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  /** How to display each compute node's dispatch mode (icon + label). Injected
   *  so the mode→display mapping stays out of the graph component. */
  dispatchMeta?: DispatchMeta
  /** Canvas controls (legend + orientation switcher). Default true. */
  showControls?: boolean
  /** The node-kind/edge-state legend specifically — small embeds (docs
   *  figures, thumbnails) turn it off while keeping the switcher. Default true. */
  showLegend?: boolean
  /** Stable identity of the workflow being shown (e.g. `${slug}/${name}`). Layout
   *  overrides are re-seeded when this or the orientation changes — NOT when the
   *  `spec` object identity changes (polling / hot-reload keeps the same content),
   *  so saved drags survive a re-read. */
  layoutKey?: string
  /** Persisted layout overrides for the CURRENT orientation, merged onto the
   *  computed default layout. Pass a memoized value so its identity is stable
   *  between unrelated re-renders. */
  layoutOverrides?: WfLayoutOverrides
  /** Fired on drag end (and on reset) with the full next overrides for the
   *  current orientation. The host persists it (e.g. per-workflow localStorage).
   *  An empty object means "back to the default layout". */
  onLayoutOverridesChange?: (next: WfLayoutOverrides) => void
  /** Which connectors run together as a ribbon: `auto` finds them, `named` uses
   *  only `cableByEdgeId`, `off` gives each connector its own space. A click on
   *  a ribbon spreads its wires. Default `auto`. */
  cable?: CableMode
  /** Cable name per edge id. Edges with one name run in one ribbon. */
  cableByEdgeId?: Record<string, string>
  /** Connector state per edge id, where the state of its two nodes does not tell it. */
  stateByEdgeId?: Record<string, FlowState>
  /** Let a graph that grew arrange its cards again, once, when it rests and is
   *  clearly easier to read afterwards. Cards that a person placed prevent it.
   *  Default true. */
  settle?: boolean
  className?: string
}

const CSS = `
@keyframes wfNodePulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--color-uikit-tone-blue) 50%,transparent)}50%{box-shadow:0 0 0 5px transparent}}
@keyframes wfCardIn{from{opacity:0}}
.wf-card-in{animation:wfCardIn 220ms ease 240ms backwards}
@media (prefers-reduced-motion:reduce){.wf-card-in{animation:none}}
`
function useInjectedStyles() {
  useEffect(() => {
    const ID = 'wf-canvas-v2-styles'
    if (document.getElementById(ID)) return
    const el = document.createElement('style')
    el.id = ID
    el.textContent = CSS
    document.head.appendChild(el)
  }, [])
}

type View = { x: number; y: number; k: number }

/** Edge flow from endpoint run states (blueprint: both undefined → idle). */
function edgeFlowFromStates(
  src?: WorkflowNodeRunStateValue,
  dst?: WorkflowNodeRunStateValue,
): FlowState {
  if (src === 'error' || dst === 'error') return 'error'
  if (src === 'progress') return 'running'
  if (src === 'done' && dst === 'progress') return 'running'
  if (src === 'done' && (dst === 'idle' || dst === 'queued' || dst == null)) return 'queued'
  if (src === 'done' && dst === 'done') return 'ok'
  return 'idle'
}

/** Flow style for a dispatch fan, from the target member's state alone. */
function fanFlow(dst?: WorkflowNodeRunStateValue): FlowState {
  if (dst === 'progress') return 'running'
  if (dst === 'done') return 'ok'
  if (dst === 'error') return 'error'
  if (dst === 'queued') return 'queued'
  return 'idle'
}

/** Fades a card in when it joins a graph that is already on screen. */
function Enter({ on, children }: { on: boolean; children: ReactNode }) {
  const [enter] = useState(on)
  return <span className={enter ? 'wf-card-in' : undefined}>{children}</span>
}

export function WorkflowCanvas({
  spec, onClipsChange, orientation: orientationProp = 'vertical', onOrientationChange,
  statusByNodeId, agentsByNodeId,
  selectedId, onSelect, showControls = true, showLegend = true,
  dispatchMeta,
  layoutKey, layoutOverrides, onLayoutOverridesChange,
  cable = 'auto', cableByEdgeId, stateByEdgeId, settle = true, className,
}: WorkflowCanvasProps) {
  useInjectedStyles()

  // Orientation lives in the canvas (the switcher is part of the component's
  // controls) but follows the prop whenever the host changes it — hosts that
  // persist a preference pass `orientation` + `onOrientationChange`; embeds
  // (docs figures) pass nothing and still get a working switcher.
  const [orientation, setOrientation] = useState<WfOrientation>(orientationProp)
  useEffect(() => { setOrientation(orientationProp) }, [orientationProp])
  const changeOrientation = useCallback((o: WfOrientation) => {
    setOrientation(o)
    onOrientationChange?.(o)
  }, [onOrientationChange])

  const clips = spec.presentation?.clips ?? []
  const [activeClip, setActiveClip] = useState<string | null>(null)
  const [selectedWire, setSelectedWire] = useState<string | null>(null)
  useEffect(() => { setSelectedWire(null); setActiveClip(null) }, [layoutKey])
  const [internalSel, setInternalSel] = useState<string | null>(null)
  const selected = selectedId !== undefined ? selectedId : internalSel
  const select = useCallback((id: string | null) => {
    if (selectedId === undefined) setInternalSel(id)
    onSelect?.(id)
  }, [selectedId, onSelect])

  const [view, setView] = useState<View>({ x: 24, y: 16, k: 1 })
  // Latest view, read by the smooth-pan animation without re-subscribing effects.
  const viewRef = useRef(view)
  viewRef.current = view
  // rAF handle for the "centre the selected node" tween (item: click a node in
  // the side panel → glide it into view). Cancelled the moment the user pans/zooms.
  const panAnimRef = useRef<number | null>(null)
  const [posOverride, setPosOverride] = useState<Record<string, { x: number; y: number }>>(
    () => layoutOverrides?.nodes ?? {},
  )

  const containerRef = useRef<HTMLDivElement>(null)
  const fitViewRef = useRef<(glide?: boolean) => void>(() => {})
  const animateRef = useRef<(to: View) => void>(() => {})
  const framed = useRef('')
  const still = useStillMotion()
  const panRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null)
  const dragRef = useRef<{ id: string; sx: number; sy: number; bx: number; by: number; moved: boolean } | null>(null)

  // Per-edge connector-tag interaction (design prototype's PipeEdge label drag):
  // dragging a tag along the FLOW axis rebends its edge (bendFracs, fed to
  // buildEdgePath); dragging ACROSS the axis lifts the tag off the line onto a
  // dashed leader (labelOffsets, in world px). Reset when the graph re-lays-out.
  const [bendFracs, setBendFracs] = useState<Record<string, number>>(() => layoutOverrides?.bends ?? {})
  const [labelOffsets, setLabelOffsets] = useState<Record<string, number>>(() => layoutOverrides?.lifts ?? {})
  const [activeTag, setActiveTag] = useState<string | null>(null)

  // Seed the drag overrides from the host's persisted layout. Keyed on the
  // workflow identity, orientation, and the overrides value — NOT on `spec`:
  // polling / hot-reload swaps the spec object identity with identical content,
  // and re-seeding there would wipe the user's saved drags (the bug this fixes).
  // The one redundant re-seed after our own onLayoutOverridesChange echo is
  // harmless (same values). Drag end is the only writer, so no mid-drag churn.
  useEffect(() => {
    setPosOverride(layoutOverrides?.nodes ?? {})
    setBendFracs(layoutOverrides?.bends ?? {})
    setLabelOffsets(layoutOverrides?.lifts ?? {})
    setActiveTag(null)
  }, [layoutKey, orientation, layoutOverrides])

  // Emit the full current override set (drag end / reset) for the host to persist.
  const emitOverrides = useCallback(
    (nodes = posOverride, bends = bendFracs, lifts = labelOffsets) => {
      onLayoutOverridesChange?.({ nodes, bends, lifts })
    },
    [onLayoutOverridesChange, posOverride, bendFracs, labelOffsets],
  )
  const resetLayout = useCallback(() => {
    setPosOverride({}); setBendFracs({}); setLabelOffsets({}); setActiveTag(null)
    // Also drop what the layout remembers of the graph's earlier shapes.
    reset()
    onLayoutOverridesChange?.({})
  }, [onLayoutOverridesChange])
  const hasOverrides =
    Object.keys(posOverride).length > 0 ||
    Object.keys(bendFracs).length > 0 ||
    Object.keys(labelOffsets).length > 0
  const tagDragRef = useRef<
    { key: string; sx: number; sy: number; startOff: number; start: Record<string, { frac: number; span: number }>; moved: boolean } | null
  >(null)

  // -- layout ----------------------------------------------------------------
  // Run again only when the shape of the graph changes: a poll that brings an
  // equal spec, or new states, must not start a transition.
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const place = `${layoutKey ?? ''}|${orientation}`
  const shape = JSON.stringify([
    spec.stages.map((s) => s.id),
    spec.nodes.map((n) => [n.id, n.stageId, nodeInputs(n).map((p) => p.name), nodeOutputs(n).map((p) => p.name), agentsByNodeId?.[n.id]?.map((a) => a.agentId)]),
    spec.edges.map((e) => [e.id, e.from, e.fromPort, e.to, e.toPort, cableByEdgeId?.[e.id]]),
    spec.presentation?.clips?.map((c) => c.edgeIds), cable, [...expanded],
  ])
  // Cards that a person placed stay: then the graph never arranges itself again.
  const { layout, calm, reset } = useFlowLayout(
    (previous) => layoutWorkflow(spec, orientation, agentsByNodeId, { cable, cableByEdgeId, expanded, previous }),
    shape, { scope: place, settle: settle && !Object.keys(posOverride).length && !Object.keys(bendFracs).length ? 1200 : false },
  )

  // -- auto-fit --------------------------------------------------------------
  const fitView = useCallback((glide = false) => {
    const el = containerRef.current
    if (!el) return
    const cw = el.clientWidth
    const ch = el.clientHeight
    if (!cw || !ch) return
    const PAD = 28
    const { x: x0, y: y0, w: bw, h: bh } = layout.flow.bounds
    // The margin of a fresh layout, on all four sides.
    const [ox, oy, w, h] = [x0 - 40, y0 - 40, bw + 80, bh + 80]
    const kFit = Math.min((cw - PAD * 2) / w, (ch - PAD * 2) / h)
    const k = Math.min(1, Math.max(0.35, kFit))
    const x = w * k <= cw - PAD ? (cw - w * k) / 2 : PAD
    const y = h * k <= ch - PAD ? (ch - h * k) / 2 : PAD
    const to = { x: x - ox * k, y: y - oy * k, k }
    // A graph that grows on screen glides into its new frame with its cards.
    if (glide) animateRef.current(to)
    else setView(to)
  }, [layout.flow])
  fitViewRef.current = fitView
  // Auto-fit only when the FRAMING actually changes — the workflow shown, its
  // orientation, or the laid-out size — NOT on every `spec` object swap. Editing
  // a node's settings hands us a new draft spec (hence a new `layout` object)
  // with identical geometry; re-fitting there would discard the pan/zoom the
  // user set while inspecting and snap the graph back to the default view.
  useEffect(() => {
    fitViewRef.current(framed.current === place && !still)
    framed.current = place
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, Math.round(layout.size.w), Math.round(layout.size.h)])

  // Drag overrides on top of the computed layout.
  const [dragging, setDragging] = useState(false)
  const moved = useMemo(() => {
    const at: Record<string, { x: number; y: number }> = {}
    for (const [id, p] of Object.entries(posOverride)) {
      for (const key of [stageKey(id), memberKey(id)]) if (layout.flow.nodes[key]) at[key] = p
    }
    return moveCards(layout.flow, at)
  }, [layout.flow, posOverride])
  const target = useMemo(() => bendRoutes(moved, bendFracs), [moved, bendFracs])
  // Everything below draws this frame, so connectors stay on their cards while both move.
  const frame = useFlowTransition(target, { instant: dragging, duration: calm ? SETTLE_MS : undefined })
  const stageRects = useMemo(
    () => Object.fromEntries(Object.keys(layout.stageRects).map((id): [string, WfRect] => [id, frame.nodes[stageKey(id)] ?? layout.stageRects[id]])),
    [layout, frame],
  )
  const nodeRects = useMemo(
    () => Object.fromEntries(Object.keys(layout.nodeRects).map((id): [string, WfRect] => [id, frame.nodes[memberKey(id)] ?? layout.nodeRects[id]])),
    [layout, frame],
  )
  const [shown, setShown] = useState(false)
  useEffect(() => setShown(true), [])
  // Read the current rects from the centre-on-select effect WITHOUT keying it on
  // rect identity — otherwise every poll/draft recompute would re-pan a selected
  // node. The effect fires on `selected` alone and reads the live rects here.
  const nodeRectsRef = useRef(nodeRects)
  nodeRectsRef.current = nodeRects
  const stageRectsRef = useRef(stageRects)
  stageRectsRef.current = stageRects

  const nodeById = useMemo(
    () => Object.fromEntries(spec.nodes.map((n) => [n.id, n])),
    [spec.nodes],
  )
  const membersByStage = useMemo(() => {
    const m = new Map<string, number>()
    for (const n of spec.nodes) m.set(n.stageId, (m.get(n.stageId) ?? 0) + 1)
    return m
  }, [spec.nodes])
  const doneByStage = useMemo(() => {
    if (!statusByNodeId) return new Map<string, number>()
    const m = new Map<string, number>()
    for (const n of spec.nodes) {
      if (statusByNodeId[n.id] === 'done') m.set(n.stageId, (m.get(n.stageId) ?? 0) + 1)
    }
    return m
  }, [spec.nodes, statusByNodeId])

  const bounds = useMemo(() => {
    let w = layout.size.w + 160
    let h = layout.size.h + 160
    for (const r of [...Object.values(stageRects), ...Object.values(nodeRects)]) {
      w = Math.max(w, r.x + r.w + 160)
      h = Math.max(h, r.y + r.h + 160)
    }
    for (const clip of spec.presentation?.clips ?? []) {
      const position = clipPosition(clip, orientation)
      w = Math.max(w, position.x + 80)
      h = Math.max(h, position.y + 80)
    }
    return { w, h }
  }, [layout.size, stageRects, nodeRects, spec.presentation, orientation])

  // A dashed group box around the member nodes of each stage. Computed from the
  // (drag-overridden) nodeRects, so it re-fits live as nodes are dragged.
  const stageGroups = useMemo(() => {
    const PAD = 14
    const byStage = new Map<string, WfRect[]>()
    for (const n of spec.nodes) {
      const r = nodeRects[n.id]
      if (!r) continue
      const arr = byStage.get(n.stageId)
      if (arr) arr.push(r)
      else byStage.set(n.stageId, [r])
    }
    const out: { id: string; x: number; y: number; w: number; h: number }[] = []
    for (const [id, rects] of byStage) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const r of rects) {
        x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y)
        x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h)
      }
      out.push({ id, x: x0 - PAD, y: y0 - PAD, w: x1 - x0 + PAD * 2, h: y1 - y0 + PAD * 2 })
    }
    return out
  }, [spec.nodes, nodeRects])

  // -- pan / zoom ------------------------------------------------------------
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      // A user gesture wins over any in-flight glide-to-node animation.
      if (panAnimRef.current != null) {
        cancelAnimationFrame(panAnimRef.current)
        panAnimRef.current = null
      }
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect()
        const cx = e.clientX - rect.left
        const cy = e.clientY - rect.top
        setView((v) => {
          const k = Math.min(2.2, Math.max(0.35, v.k * (e.deltaY < 0 ? 1.08 : 1 / 1.08)))
          const wx = (cx - v.x) / v.k
          const wy = (cy - v.y) / v.k
          return { k, x: cx - wx * k, y: cy - wy * k }
        })
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }))
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // -- smooth pan to a node --------------------------------------------------
  const cancelPanAnim = useCallback(() => {
    if (panAnimRef.current != null) {
      cancelAnimationFrame(panAnimRef.current)
      panAnimRef.current = null
    }
  }, [])
  // Glide from where we are to a target, easing out. Any concurrent pan/zoom cancels it, so it never fights
  // the user's own gesture.
  const animateViewTo = useCallback((to: View) => {
    cancelPanAnim()
    const start = viewRef.current
    const t0 = performance.now()
    const DUR = 420
    const ease = (p: number) => 1 - Math.pow(1 - p, 3)
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / DUR)
      const e = ease(p)
      setView({ x: start.x + (to.x - start.x) * e, y: start.y + (to.y - start.y) * e, k: start.k + (to.k - start.k) * e })
      panAnimRef.current = p < 1 ? requestAnimationFrame(step) : null
    }
    panAnimRef.current = requestAnimationFrame(step)
  }, [cancelPanAnim])
  animateRef.current = animateViewTo

  // When the selection changes (typically from the side-panel outline), bring
  // the node into view if it is off-screen — centred, at the CURRENT zoom. A
  // node the user clicked on the canvas is already visible, so this no-ops there.
  useEffect(() => {
    if (!selected) return
    const el = containerRef.current
    if (!el) return
    const r = nodeRectsRef.current[selected] ?? stageRectsRef.current[selected]
    if (!r) return
    const cw = el.clientWidth
    const ch = el.clientHeight
    if (!cw || !ch) return
    const v = viewRef.current
    const wx = r.x + r.w / 2
    const wy = r.y + r.h / 2
    const sx = v.x + wx * v.k
    const sy = v.y + wy * v.k
    const PAD = 44
    const onScreen = sx >= PAD && sx <= cw - PAD && sy >= PAD && sy <= ch - PAD
    if (onScreen) return
    animateViewTo({ x: cw / 2 - wx * v.k, y: ch / 2 - wy * v.k, k: v.k })
  }, [selected, animateViewTo])
  // Stop any in-flight tween on unmount.
  useEffect(() => cancelPanAnim, [cancelPanAnim])

  const onBgDown = (e: ReactPointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-node]')) return
    cancelPanAnim()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    panRef.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }
    select(null)
  }
  const onBgMove = (e: ReactPointerEvent) => {
    const p = panRef.current
    if (!p) return
    setView((v) => ({ ...v, x: p.vx + (e.clientX - p.x), y: p.vy + (e.clientY - p.y) }))
  }
  const onBgUp = (e: ReactPointerEvent) => {
    panRef.current = null
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId) } catch { /* noop */ }
  }

  const cardHandlers = (id: string, rect: WfRect) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      e.stopPropagation()
      cancelPanAnim()
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      dragRef.current = { id, sx: e.clientX, sy: e.clientY, bx: rect.x, by: rect.y, moved: false }
    },
    onPointerMove: (e: ReactPointerEvent) => {
      const d = dragRef.current
      if (!d || d.id !== id) return
      const dx = (e.clientX - d.sx) / view.k
      const dy = (e.clientY - d.sy) / view.k
      if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true
      if (!d.moved) return
      setDragging(true)
      setPosOverride((o) => ({ ...o, [id]: { x: d.bx + dx, y: d.by + dy } }))
    },
    onPointerUp: (e: ReactPointerEvent) => {
      const d = dragRef.current
      dragRef.current = null
      setDragging(false)
      try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId) } catch { /* noop */ }
      if (!d) return
      // A real drag → persist the new positions; a click → toggle selection.
      if (d.moved) emitOverrides()
      else select(id === selected ? null : id)
    },
  })

  // Connector-tag drag (design's PipeEdge label drag): along the flow axis it
  // rebends the edge (bendFrac); across it, it lifts the tag onto a leader
  // (labelOffset). stopPropagation keeps the canvas from panning underneath.
  const tagHandlers = (pill: Pill) => {
    const end = (e: ReactPointerEvent) => {
      const d = tagDragRef.current
      tagDragRef.current = null
      setActiveTag(null)
      setDragging(false)
      try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId) } catch { /* noop */ }
      if (d?.moved) emitOverrides()
    }
    return {
      onPointerDown: (e: ReactPointerEvent) => {
        e.stopPropagation()
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        const f = verticalPrimary ? 'y' : 'x'
        // The wires of a ribbon whose jogs run side by side bend together.
        const start: Record<string, { frac: number; span: number }> = {}
        let own: number | undefined
        for (const key of [pill.key, ...pill.keys]) {
          const frac = bendOf(target, key)
          const r = target.routes[key]
          if (frac === null || !r) continue
          const span = r.points[r.points.length - 1][f] - r.points[0][f]
          const at = r.points[0][f] + frac * span
          own ??= at
          if (Math.abs(at - own) < 40) start[key] = { frac, span }
        }
        tagDragRef.current = {
          key: pill.key, sx: e.clientX, sy: e.clientY,
          startOff: labelOffsets[pill.key] ?? 0, start, moved: false,
        }
        setActiveTag(pill.key)
      },
      onPointerMove: (e: ReactPointerEvent) => {
        const d = tagDragRef.current
        if (!d || d.key !== pill.key) return
        const dx = (e.clientX - d.sx) / view.k
        const dy = (e.clientY - d.sy) / view.k
        if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true
        if (!d.moved) return
        setDragging(true)
        const primary = verticalPrimary ? dy : dx   // flow axis → bend
        const perp = verticalPrimary ? dx : dy       // side axis → lift
        if (Math.abs(primary) > 3) {
          setBendFracs((p) => ({
            ...p,
            ...Object.fromEntries(Object.entries(d.start).map(([k, b]) => [k, b.frac + primary / b.span])),
          }))
        }
        let off = Math.max(-400, Math.min(400, d.startOff + perp))
        if (Math.abs(off) <= 3) off = 0   // snap back onto the line
        setLabelOffsets((p) => ({ ...p, [pill.key]: off }))
      },
      onPointerUp: end,
      onPointerCancel: end,
    }
  }

  const verticalPrimary = orientation === 'vertical'

  // -- connectors ------------------------------------------------------------
  const links = useMemo(() => new Map(layout.links.map((l) => [l.key, l])), [layout.links])
  const specEdges = useMemo(() => new Map(spec.edges.map((e) => [e.id, e])), [spec.edges])
  const states = useMemo(() => {
    const out: Record<string, FlowState> = {}
    for (const l of layout.links) {
      const e = l.edgeId === undefined ? undefined : specEdges.get(l.edgeId)
      out[l.key] = e
        ? stateByEdgeId?.[e.id] ?? edgeFlowFromStates(statusByNodeId?.[e.from], statusByNodeId?.[e.to])
        : l.fan ? fanFlow(statusByNodeId?.[l.fan]) : 'idle'
    }
    return out
  }, [layout.links, specEdges, statusByNodeId, stateByEdgeId])

  // A wire in manual clips follows the clips, not the engine.
  const drawn = useMemo<FlowLayout>(() => {
    if (!clips.length) return frame
    const routes = { ...frame.routes }
    const taken = new Set<string>()
    for (const e of spec.edges) {
      const via = clips.filter((c) => c.edgeIds.includes(e.id))
      const r = routes[e.id]
      if (!via.length || !r) continue
      const port = (id: string, dir: 'in' | 'out', name: string | undefined) => {
        const list = dir === 'in' ? nodeInputs(nodeById[id]) : nodeOutputs(nodeById[id])
        const i = Math.max(0, list.findIndex((p) => p.name === (name ?? dir)))
        return portAnchor(nodeRects[id], dir, i, list.length, orientation)
      }
      routes[e.id] = clipRoute(e.id, [r.from, r.to], port(e.from, 'out', e.fromPort), port(e.to, 'in', e.toPort), via, e.id, orientation)
      taken.add(e.id)
    }
    if (!taken.size) return frame
    const cables = frame.cables.map((c) => ({ ...c, edges: c.edges.filter((id) => !taken.has(id)) })).filter((c) => c.edges.length > 1)
    return { ...frame, routes, cables }
  }, [frame, clips, spec.edges, nodeById, nodeRects, orientation])

  // Pills keep their place on the wire while it moves.
  const pills = useMemo(() => {
    const avoid = [...Object.values(moved.nodes), ...layout.agentRects]
    return placePills(spec, layout.links, moved, avoid)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the layout stands for the spec
  }, [layout, moved])

  const lastDot = (key: string): number => {
    // Pull the arrowhead back to clear the port dot: a collect dot has a second ring.
    const e = specEdges.get(key.replace(/#dn$/, ''))
    const id = links.get(key)?.fan ?? e?.to
    if (id === undefined || !nodeById[id] || key.endsWith('#up')) return 0
    const ins = nodeInputs(nodeById[id])
    return (ins.find((p) => p.name === (e?.toPort ?? 'in')) ?? ins[0])?.collect ? 7 : 3.5
  }

  // Selection highlight colour = the selected node's own run-state colour (a
  // stage, or an idle / not-yet-run node, reads as neutral muted), so a
  // highlighted node's border + its edges match its state — never a fixed
  // accent. Mirrors PipelineGraph's status-driven selection.
  const selColor = selected
    ? (WF_STATE_COLOR[statusByNodeId?.[selected] ?? 'idle'] ?? 'var(--color-uikit-muted)')
    : 'var(--color-uikit-accent)'

  const emphasis = (key: string): FlowEmphasis => {
    const l = links.get(key)
    // One spec edge can be two connectors: into the next stage, and out of it.
    const held = activeTag ? links.get(activeTag)?.edgeId : undefined
    if (selected && l?.ids.includes(selected)) return 'hot'
    if (l?.edgeId !== undefined && (l.edgeId === held || l.edgeId === selectedWire)) return 'hot'
    return selected || activeTag ? 'dim' : undefined
  }
  const hotColor = (key: string) =>
    selected && links.get(key)?.ids.includes(selected)
      ? selColor
      : states[key] === 'idle' ? 'var(--color-uikit-muted)' : undefined
  const clickable = !!onClipsChange || clips.length > 0

  // -- render ----------------------------------------------------------------
  return (
    <div
      ref={containerRef}
      role="application"
      aria-label={`${spec.name} workflow canvas`}
      onPointerDown={onBgDown}
      onPointerMove={onBgMove}
      onPointerUp={onBgUp}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('[data-node]')) return
        fitViewRef.current()
      }}
      className={cn('relative w-full h-full overflow-hidden select-none cursor-grab active:cursor-grabbing outline-none', className)}
      style={{
        backgroundColor: 'var(--color-uikit-canvas-bg, var(--color-uikit-panel))',
        backgroundImage: `radial-gradient(circle, var(--color-uikit-canvas-dot, var(--color-uikit-faint)) ${Math.max(0.6, 1.2 * view.k)}px, transparent ${Math.max(0.9, 1.5 * view.k)}px)`,
        backgroundSize: `${Math.max(8, 20 * view.k)}px ${Math.max(8, 20 * view.k)}px`,
        backgroundPosition: `${view.x}px ${view.y}px`,
        backgroundRepeat: 'repeat',
      }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
      >
        {/* Stage group boxes — a dashed enclosure around each stage's member
            nodes, painted at the bottom so edges and cards sit on top. Re-fits
            live on drag (reads the overridden nodeRects). Whitish in both themes
            via theme-swapped --wf-stage-* tokens (a stronger white in light mode,
            where a faint white on the cream canvas was invisible). */}
        {stageGroups.map((g) => (
          <div
            key={g.id}
            aria-hidden
            style={{
              position: 'absolute', left: g.x, top: g.y, width: g.w, height: g.h,
              border: '1px dashed var(--wf-stage-border)',
              background: 'var(--wf-stage-fill)',
              borderRadius: 12, pointerEvents: 'none',
            }}
          />
        ))}
        <svg width={bounds.w} height={bounds.h} className="absolute top-0 left-0 pointer-events-none overflow-visible">
          <FlowConnectors
            layout={drawn} states={states} emphasis={emphasis} hotColor={hotColor} endGap={lastDot}
            dataId={(key) => links.get(key)?.edgeId}
            onWireClick={clickable ? (key) => {
              const id = links.get(key)?.edgeId
              if (id === undefined) return
              setSelectedWire(id)
              setActiveClip(clips.find((c) => c.edgeIds.includes(id))?.id ?? '')
            } : undefined}
            onCableClick={(id) => setExpanded((old) => {
              const next = new Set(old)
              if (!next.delete(id)) next.add(id)
              return next
            })}
          />

          {/* Tag leaders — a straight dashed line from a lifted tag back to the
              point on its edge it annotates (design's displaced-label leader).
              World coords (labelPos is already un-swapped), tinted to the edge. */}
          {pills.map((p) => {
            const off = labelOffsets[p.key] ?? 0
            const r = drawn.routes[p.key]
            if (!r || Math.abs(off) <= 0.5) return null
            const anchor = pointOn(r, p.at)
            const lx = anchor.x + (verticalPrimary ? off : 0)
            const ly = anchor.y + (verticalPrimary ? 0 : off)
            // On a run across the flow the leader would double the wire: start
            // it where it leaves the run, or hide it while the tag is on it.
            let sx = anchor.x
            let sy = anchor.y
            const run = runAt(r, anchor, verticalPrimary)
            if (run) {
              if (verticalPrimary) sx = Math.max(run[0], Math.min(run[1], lx))
              else sy = Math.max(run[0], Math.min(run[1], ly))
            }
            if (Math.abs(lx - sx) <= 0.5 && Math.abs(ly - sy) <= 0.5) return null
            const active = activeTag === p.key
            const hot = emphasis(p.key) === 'hot' && !active
            return (
              <line
                key={`lead-${p.key}`}
                x1={sx} y1={sy} x2={lx} y2={ly}
                stroke={(hot && hotColor(p.key)) || WIRE_STYLE[states[p.key]].color} strokeWidth={active ? 1.2 : 0.8}
                strokeDasharray="2 2" opacity={active ? 0.9 : 0.55}
              />
            )
          })}

          {/* uda → agent connectors — a quiet dendrite linking a uda card to
              its fanned agent instances: a shared spine that branches into each
              agent with the SAME rounded corners as the main edges (roundedPath),
              so it reads as part of the graph, not a sharp bracket. Joined to
              the card from below (horizontal) or off its right side (vertical);
              drawn under the HTML agent cards. */}
          {spec.nodes.map((n) => {
            const raw = layout.agentRects.filter((a) => a.nodeId === n.id)
            const node = nodeRects[n.id]
            const base = layout.nodeRects[n.id]
            if (!raw.length || !node || !base) return null
            const dx = node.x - base.x
            const dy = node.y - base.y
            const agentsPos = raw.map((r) => ({ x: r.x + dx, y: r.y + dy, w: r.w, h: r.h }))
            const colLeft = Math.min(...agentsPos.map((a) => a.x))
            // One rounded branch per agent; the shared trunk segments overlay
            // (same solid colour) into a single spine.
            const branches = agentsPos.map((a) => {
              const ay = a.y + a.h / 2
              if (verticalPrimary) {
                // Trunk in the gap off the card's right side.
                const spineX = colLeft - 12
                const nx = node.x + node.w
                const ny = node.y + node.h / 2
                return roundedPath([{ x: nx, y: ny }, { x: spineX, y: ny }, { x: spineX, y: ay }, { x: a.x, y: ay }], 9)
              }
              // Trunk ALIGNED with the card's left border, dropping from its
              // bottom-left corner, then a rounded branch into each agent.
              const spineX = node.x
              return roundedPath([{ x: spineX, y: node.y + node.h }, { x: spineX, y: ay }, { x: a.x, y: ay }], 9)
            })
            return (
              <path
                key={`agentlink-${n.id}`}
                d={branches.join(' ')} fill="none"
                stroke="color-mix(in srgb, var(--color-uikit-ink) 22%, var(--color-uikit-panel))"
                strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round"
              />
            )
          })}
        </svg>

        {clips.map(c => <CableClipHandle key={c.id} clip={c} orientation={orientation} zoom={view.k}
          onOpen={() => setActiveClip(c.id)} onMove={onClipsChange ? (x,y) => onClipsChange(
            clips.map(item => item.id === c.id ? {...item,x:Math.max(0,x),y:Math.max(0,y)} : item)) : undefined} />)}
        {/* agent instances (run overlay) — rendered BEFORE the node cards so a
            uda card always stacks above its own agents. */}
        {layout.agentRects.map((a) => {
          const agents = agentsByNodeId?.[a.nodeId] ?? []
          const agent = agents.find((x) => x.agentId === a.agentId)
          if (!agent) return null
          const now = nodeRects[a.nodeId]
          const base = layout.nodeRects[a.nodeId]
          const dx = now && base ? now.x - base.x : 0
          const dy = now && base ? now.y - base.y : 0
          return (
            <AgentInstanceCard
              key={`${a.nodeId}:${a.agentId}`}
              agent={agent}
              pos={{ x: a.x + dx, y: a.y + dy }}
              // Agent cards are node-like sub-cards — never dimmed on selection.
              dimmed={false}
            />
          )
        })}

        {/* stage nodes (hubs) */}
        {spec.stages.map((s) => {
          const r = stageRects[s.id]
          if (!r) return null
          return (
            <Enter key={s.id} on={shown}><StageNode
              stage={s}
              memberCount={membersByStage.get(s.id) ?? 0}
              doneCount={statusByNodeId ? (doneByStage.get(s.id) ?? 0) : undefined}
              pos={{ x: r.x, y: r.y }}
              selected={selected === s.id}
              // Never dim non-selected nodes — selection reads via the status
              // border + shadow (PipelineGraph parity); only edges/tags fade.
              dimmed={false}
              {...cardHandlers(s.id, r)}
            /></Enter>
          )
        })}

        {/* member nodes */}
        {spec.nodes.map((n) => {
          const r = nodeRects[n.id]
          if (!r) return null
          const common = {
            pos: { x: r.x, y: r.y },
            state: statusByNodeId?.[n.id],
            selected: selected === n.id,
            // Non-selected nodes are never dimmed (PipelineGraph parity).
            dimmed: false,
            ...cardHandlers(n.id, r),
          }
          const card = () => { switch (n.kind) {
            case 'compute': return <ComputeNodeCard node={n} dispatchMeta={dispatchMeta} {...common} />
            case 'uda': return <UdaNodeCard node={n} {...common} />
            case 'sampler': return <SamplerNodeCard node={n} {...common} />
            case 'control': return <ControlNodeCard node={n} {...common} />
          } }
          return <Enter key={n.id} on={shown}>{card()}</Enter>
        })}

        {/* port markers — dots on every member port, name micro-pills for
            custom-named ports (PipelineGraph's port-label pattern; keeps
            port names off the edges, where parallel fans would collide) */}
        {spec.nodes.map((n) => {
          const r = nodeRects[n.id]
          if (!r) return null
          // Port dots belong to their node card, which is never dimmed — so
          // they stay crisp too; only edges/tags fade on selection.
          const dim = false
          const ins = nodeInputs(n)
          const outs = nodeOutputs(n)
          const marker = (p: { name: string; collect?: boolean }, i: number, count: number, dir: 'in' | 'out') => {
            const a = portAnchor(r, dir, i, count, orientation)
            const named = p.name !== (dir === 'in' ? 'in' : 'out')
            const labelOffset = dir === 'in' ? -11 : 11
            const isCollect = dir === 'in' && p.collect === true
            // Semantic accent for branch outputs — only condition's true/false
            // (green/red); every other port stays the neutral muted dot.
            const accent = dir === 'out' ? outputPortColor(n, p.name) : undefined
            const dotColor = accent ?? 'var(--color-uikit-muted)'
            return (
              <span key={`${n.id}-${dir}-${p.name}-${i}`} style={{ opacity: dim ? 0.3 : 1, transition: 'opacity 160ms ease' }}>
                <span style={{
                  position: 'absolute', left: a.x - 3, top: a.y - 3,
                  width: 6, height: 6, borderRadius: 3,
                  background: 'var(--color-uikit-panel)',
                  // Accented branch dots get a slightly heavier ring so the tone
                  // reads at 6px; neutral dots keep the 1px muted outline.
                  border: `${accent ? 1.5 : 1}px solid ${dotColor}`,
                  // collect ports (fan-in) get a second ring
                  boxShadow: isCollect ? '0 0 0 2.5px var(--color-uikit-panel), 0 0 0 3.5px var(--color-uikit-muted)' : undefined,
                  zIndex: 3, pointerEvents: 'none',
                }} />
                {named && (
                  <span style={{
                    position: 'absolute',
                    left: orientation === 'vertical' ? a.x : a.x + labelOffset,
                    top: orientation === 'vertical' ? a.y + labelOffset : a.y,
                    transform: orientation === 'vertical'
                      ? 'translate(-50%, -50%)'
                      : `translate(${dir === 'in' ? '-100%' : '0'}, -50%)`,
                    fontFamily: 'var(--font-uikit-mono)', fontSize: 8.5, lineHeight: 1,
                    padding: '1px 4px', borderRadius: 4,
                    background: 'var(--color-uikit-canvas-bg, var(--color-uikit-panel))',
                    // Match the dot's accent (true→green / false→red) so the
                    // label + dot read as one branch signal; neutral otherwise.
                    color: dotColor,
                    whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 3,
                  }}>
                    {p.name}
                  </span>
                )}
              </span>
            )
          }
          return (
            <Enter key={`ports-${n.id}`} on={shown}>
              {ins.map((p, i) => marker(p, i, ins.length, 'in'))}
              {outs.map((p, i) => marker(p, i, outs.length, 'out'))}
            </Enter>
          )
        })}

        {/* Connector tag pills — auto-placed on the routed path, then draggable:
            along the flow axis to rebend the edge, across it to lift onto a
            leader. Styled to the design's edge label (panel fill, 1px flow-colour
            border, rx3, faint drop shadow, mono 9/600/.04em text in the flow
            colour). */}
        {pills.map((p) => {
          const r = drawn.routes[p.key]
          if (!r) return null
          const off = labelOffsets[p.key] ?? 0
          const base = pointOn(r, p.at)
          const left = base.x + (verticalPrimary ? off : 0)
          const top = base.y + (verticalPrimary ? 0 : off)
          const hot = !!selected && p.keys.some((k) => links.get(k)?.ids.includes(selected))
          const active = activeTag === p.key
          const state = states[p.key]
          const color = hot ? selColor : WIRE_STYLE[state].color
          // Idle (unexecuted) edges use --edge-idle: fine as a thin line on the
          // canvas, but too faint as filled-pill text/border on the dark panel
          // (~1.5:1). Read the pill in the muted token instead — legible in both
          // themes — while the edge line + leader keep their quiet idle grey.
          const tagColor = !hot && state === 'idle' ? 'var(--color-uikit-muted)' : color
          return (
            <span
              key={`tag-${p.key}`}
              {...tagHandlers(p)}
              style={{
                position: 'absolute', left, top,
                transform: 'translate(-50%, -50%)',
                fontFamily: 'var(--font-uikit-mono)', fontSize: 9, fontWeight: 600,
                letterSpacing: '.04em', lineHeight: 1,
                padding: '2px 6px', borderRadius: 3,
                background: 'var(--color-uikit-panel, #fcfbf7)',
                border: `${active ? 1.4 : 1}px solid ${tagColor}`,
                color: tagColor,
                boxShadow: active
                  ? `0 0 0 2px color-mix(in oklab, ${tagColor} 30%, transparent), 0 1px 1px rgba(0,0,0,.06)`
                  : '0 1px 1px rgba(0,0,0,.06)',
                whiteSpace: 'nowrap',
                cursor: 'move', userSelect: 'none', pointerEvents: 'auto',
                touchAction: 'none', zIndex: 4,
                // Fade only tags whose edge doesn't touch the selected node.
                opacity: !!selected && !hot ? 0.4 : 1,
                transition: 'opacity 160ms ease, box-shadow 120ms ease, border-color 120ms ease',
              }}
            >
              {p.label}
            </span>
          )
        })}
      </div>

      {showControls && (onClipsChange || clips.length>0) && spec.edges.length>=2 && <CableClipTools
        key={String(activeClip) + '/' + (clips.find(c=>c.id===activeClip)?.edgeIds.join(',')??'')}
        active={activeClip} setActive={id=>{setActiveClip(id);if(id===null)setSelectedWire(null)}} edges={spec.edges} clips={clips}
        selected={selectedWire} wireState={selectedWire ? states[selectedWire] ?? states[selectedWire + '#up'] : undefined} setSelected={setSelectedWire} onChange={onClipsChange} newPosition={()=>{
          const area=containerRef.current
          return clipPosition({x:Math.max(0,Math.round(((area?.clientWidth??400)/2-view.x)/view.k)),
            y:Math.max(0,Math.round(((area?.clientHeight??400)/2-view.y)/view.k))},orientation)
        }} />}
      {showControls && showLegend && <Legend />}
      {showControls && (
        <CanvasControls
          orientation={orientation}
          onOrientationChange={changeOrientation}
          canReset={hasOverrides}
          onReset={resetLayout}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Canvas controls — the top-right toolbar (reset + orientation switch).
// ---------------------------------------------------------------------------

// A miniature of what the layout actually does: a root node fanning to two
// children — downward for vertical, rightward for horizontal (the lucide
// `network` glyph, inlined + rotated so embeds don't need the peer dep).
function OrientIcon({ o }: { o: WfOrientation }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g transform={o === 'horizontal' ? 'rotate(-90 12 12)' : undefined}>
        <rect x="9" y="2" width="6" height="6" rx="1.5" />
        <rect x="2" y="16" width="6" height="6" rx="1.5" />
        <rect x="16" y="16" width="6" height="6" rx="1.5" />
        <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />
        <path d="M12 12V8" />
      </g>
    </svg>
  )
}

// Canvas control cluster — ONE quiet glass toolbar (top-right) holding the
// reset control (only once a drag has been saved) + the orientation switch.
// The inner buttons match the app's segmented controls (e.g. the profile page's
// GridColsToggle): transparent, an ink-8% pill on the active/hovered one, muted
// otherwise — rather than separate heavy pills. Inline SVG (no lucide) so embeds
// don't need the peer dep.
function CanvasControls({ orientation, onOrientationChange, canReset, onReset }: {
  orientation: WfOrientation
  onOrientationChange: (o: WfOrientation) => void
  canReset: boolean
  onReset: () => void
}) {
  const [resetHov, setResetHov] = useState(false)
  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      style={{
        // left/bottom pinned to auto INLINE: host scopes (docs figures) carry a
        // broad `[role=application] > div { left:0 }` rule that would otherwise
        // stretch this bar across the canvas.
        position: 'absolute', top: 12, right: 12, left: 'auto', bottom: 'auto', zIndex: 6,
        width: 'max-content',
        // No glass card of its own: the orientation switch is the kit's
        // segmented control (Tabs variant="segment", the profile pages'
        // list/grid toggle), whose track is the surface. A second frame around
        // it read as a different control from every other segment toggle.
        display: 'inline-flex', alignItems: 'center', gap: 6,
      }}
    >
      {canReset && (
        <>
          {/* Kit Tooltip, not `title` — one tooltip look across the canvas and
              the rest of the kit. aria-label stays: the tooltip is the visual
              affordance, the label is what a screen reader reads. */}
          <Tooltip>
          <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onReset}
            onMouseEnter={() => setResetHov(true)}
            onMouseLeave={() => setResetHov(false)}
            aria-label="Reset layout"
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 24, height: 24, padding: 0, border: 'none', borderRadius: 6, cursor: 'pointer',
              color: resetHov ? 'var(--color-uikit-ink)' : 'var(--color-uikit-muted)',
              // On the segment track's ground, so it reads as a control over
              // the canvas dots the way the switch beside it does.
              background: resetHov ? 'color-mix(in oklab, var(--color-uikit-ink) 8%, transparent)' : 'var(--color-uikit-ink-5)',
              transition: 'background 120ms ease, color 120ms ease',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
          </TooltipTrigger>
          <TooltipContent>Reset layout — restore the default node &amp; tag positions</TooltipContent>
          </Tooltip>
        </>
      )}
      <Tabs
        variant="segment"
        size="md"
        value={orientation}
        onChange={(v) => onOrientationChange(v as WfOrientation)}
        tabs={(['vertical', 'horizontal'] as const).map((o) => ({
          value: o,
          title: o === 'vertical' ? 'Vertical layout (top → bottom)' : 'Horizontal layout (left → right)',
          label: <OrientIcon o={o} />,
        }))}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Legend — draggable glass card: node kinds + edge states.
// ---------------------------------------------------------------------------

const LEGEND_KINDS = ['stage', 'compute', 'uda', 'sampler', 'control'] as const
const LEGEND_FLOWS: FlowState[] = ['idle', 'queued', 'running', 'ok', 'error']

function Legend() {
  const [pos, setPos] = useState({ x: 14, y: 12 })
  const drag = useRef<{ sx: number; sy: number; bx: number; by: number } | null>(null)
  return (
    <div
      onPointerDown={(e) => {
        e.stopPropagation()
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        drag.current = { sx: e.clientX, sy: e.clientY, bx: pos.x, by: pos.y }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        e.stopPropagation()
        setPos({ x: Math.max(0, d.bx + e.clientX - d.sx), y: Math.max(0, d.by + e.clientY - d.sy) })
      }}
      onPointerUp={(e) => {
        drag.current = null
        try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId) } catch { /* noop */ }
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      style={{
        // Inline display (not Tailwind's `hidden sm:flex`): host apps can load
        // other scoped Tailwind bundles whose `.hidden` rule would win the
        // cascade and permanently suppress the legend.
        display: 'flex',
        position: 'absolute', left: pos.x, top: pos.y, zIndex: 6,
        background: 'color-mix(in oklab, var(--color-uikit-panel) 88%, transparent)',
        backdropFilter: 'blur(8px) saturate(1.05)',
        WebkitBackdropFilter: 'blur(8px) saturate(1.05)',
        border: '1px solid color-mix(in oklab, var(--color-uikit-faint) 70%, transparent)',
        borderRadius: 8,
        boxShadow: '0 1px 2px rgba(0,0,0,.06)',
        fontFamily: 'var(--font-uikit-mono)',
        color: 'var(--color-uikit-muted)',
        cursor: 'grab', userSelect: 'none', touchAction: 'none',
        flexDirection: 'column', alignItems: 'flex-start', gap: 4,
        padding: '8px 10px', fontSize: 10.5, letterSpacing: '.04em', whiteSpace: 'nowrap',
      }}
    >
      <span style={{
        fontSize: 9.5, letterSpacing: '.12em', textTransform: 'uppercase', opacity: 0.7,
        paddingBottom: 2, marginBottom: 2, width: '100%',
        borderBottom: '1px solid color-mix(in oklab, var(--color-uikit-faint) 80%, transparent)',
      }}>nodes</span>
      {LEGEND_KINDS.map((k) => (
        <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {/* Type is the icon; colour is reserved for status, so the legend glyph
              is neutral (the edges section below is the status-colour key). */}
          <NodeKindIcon icon={WF_KIND_ICON[k]} color="var(--color-uikit-muted)" size={12} />
          <span style={{ opacity: 0.9 }}>{k}</span>
        </span>
      ))}
      <span style={{
        fontSize: 9.5, letterSpacing: '.12em', textTransform: 'uppercase', opacity: 0.7,
        padding: '4px 0 2px', marginBottom: 2, width: '100%',
        borderBottom: '1px solid color-mix(in oklab, var(--color-uikit-faint) 80%, transparent)',
      }}>edges</span>
      {LEGEND_FLOWS.map((f) => (
        <span key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <FlowSample state={f} width={30} />
          <span style={{ opacity: 0.9 }}>{WIRE_STYLE[f].label}</span>
        </span>
      ))}
    </div>
  )
}
