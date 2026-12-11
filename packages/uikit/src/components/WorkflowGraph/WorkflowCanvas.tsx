/**
 * WorkflowCanvas — the Workflow v2 stage-hub canvas, in PipelineGraph's
 * visual language: beige dot-grid plane, 156×72 status-tinted node cards,
 * orthogonal rounded edges that detour around cards, connector tag pills,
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
 * Edge routing reuses PipelineGraph's buildEdgePath (horizontal-primary);
 * vertical-primary edges are routed in axis-swapped space and rendered under
 * a matrix(0,1,1,0,0,0) reflection, so obstacle detours work in both
 * orientations.
 */
import {
  useCallback, useEffect, useMemo, useRef, useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { cn } from '../../lib/utils'
import { buildEdgePath, type Obstacle, type Pt } from '../PipelineGraph/edge-path'
import { FLOW, type EdgeFlow } from '../PipelineGraph/flow'
import { cablePath, clipPosition } from './cableClips'
import { CableClipHandle, CableClipTools } from './CableClipTools'
import type { WorkflowCableClip } from './spec'
import { clearOffset, type Rect } from '../PipelineGraph/tag-place'
import {
  labelAnchor, layoutWorkflow, portAnchor, roundedPath,
  type WfOrientation, type WfRect, type WfLayoutOverrides,
} from './layout'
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
  className?: string
}

const CSS = `
@keyframes wfNodePulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--color-uikit-tone-blue) 50%,transparent)}50%{box-shadow:0 0 0 5px transparent}}
@keyframes wfEdgeFlow{to{stroke-dashoffset:-22}}
.wf-edge-flow{animation:wfEdgeFlow .9s linear infinite}
@keyframes wfEdgeQueued{to{stroke-dashoffset:-18}}
.wf-edge-queued{animation:wfEdgeQueued 2.6s linear infinite;opacity:.8}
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
): EdgeFlow {
  if (src === 'error' || dst === 'error') return 'error'
  if (src === 'progress') return 'running'
  if (src === 'done' && dst === 'progress') return 'running'
  if (src === 'done' && (dst === 'idle' || dst === 'queued' || dst == null)) return 'queued'
  if (src === 'done' && dst === 'done') return 'ok'
  return 'idle'
}

/** Flow style for a dispatch fan, from the target member's state alone. */
function fanFlow(dst?: WorkflowNodeRunStateValue): EdgeFlow {
  if (dst === 'progress') return 'running'
  if (dst === 'done') return 'ok'
  if (dst === 'error') return 'error'
  if (dst === 'queued') return 'queued'
  return 'idle'
}

const swap = (p: Pt): Pt => ({ x: p.y, y: p.x })
// Generous obstacle padding: routed edges detour PAD px away from this
// boundary, so lines keep clear daylight from card edges.
const swapRect = (r: WfRect): Obstacle => ({ x0: r.y - 8, y0: r.x - 8, x1: r.y + r.h + 8, y1: r.x + r.w + 8 })
const rectObstacle = (r: WfRect): Obstacle => ({ x0: r.x - 8, y0: r.y - 8, x1: r.x + r.w + 8, y1: r.y + r.h + 8 })
// An edge's OWN endpoint card, for the router's fromRect/toRect channel. Note
// the absent 8 px growth the obstacle forms carry: a port sits exactly ON its
// card's boundary, so a grown rect would swallow the port and make every edge
// read as cutting the card it departs from.
const swapEndRect = (r: WfRect): Obstacle => ({ x0: r.y, y0: r.x, x1: r.y + r.h, y1: r.x + r.w })
const endRect = (r: WfRect): Obstacle => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h })

interface Seg {
  key: string
  d: string
  flow: EdgeFlow
  to: Pt
  /** Selection ids that keep this segment "hot" (undimmed + accented). */
  hotIds: string[]
  label: string | null
  labelPos: Pt | null
  spine?: boolean
  /** Path was built in axis-swapped space (render under the reflection). */
  swapped: boolean
  /** Arrowhead direction: along the flow axis, or ±side axis (hub side faces). */
  arrow: 'flow' | 's+' | 's-'
  /** Present on bend-capable (buildEdgePath-routed) segments that carry a tag:
   *  the bendFrac key, the flow-axis span (so a tag drag maps to a bendFrac), and
   *  the current jog anchor — the on-line point a *touched* tag rides, tracking
   *  the bend smoothly. Absent on hand-routed hub side segments (their tags only
   *  lift, never bend). */
  bend?: { key: string; span: number; anchor: Pt; cross?: [number, number] }
  /** The kind of port dot this segment arrives at, so the arrowhead can be
   *  pulled back exactly enough to clear it: `normal` (a plain 6px dot — hug
   *  it), `collect` (a fan-in dot with a second ring — clear the wider ring).
   *  Absent for stage/spine arrivals, which have no dot (arrow hugs the card). */
  toDot?: 'normal' | 'collect'
}

export function WorkflowCanvas({
  spec, onClipsChange, orientation: orientationProp = 'vertical', onOrientationChange,
  statusByNodeId, agentsByNodeId,
  selectedId, onSelect, showControls = true, showLegend = true,
  dispatchMeta,
  layoutKey, layoutOverrides, onLayoutOverridesChange, className,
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
  const wireIds = useMemo(() => new Set(spec.edges.map(e => e.id)), [spec.edges])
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
  const fitViewRef = useRef<() => void>(() => {})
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
    onLayoutOverridesChange?.({})
  }, [onLayoutOverridesChange])
  const hasOverrides =
    Object.keys(posOverride).length > 0 ||
    Object.keys(bendFracs).length > 0 ||
    Object.keys(labelOffsets).length > 0
  const tagDragRef = useRef<
    { key: string; sx: number; sy: number; span: number; startFrac: number; startOff: number; bendable: boolean; moved: boolean } | null
  >(null)

  const layout = useMemo(
    () => layoutWorkflow(spec, orientation, agentsByNodeId),
    [spec, orientation, agentsByNodeId],
  )

  // -- auto-fit --------------------------------------------------------------
  const fitView = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    const cw = el.clientWidth
    const ch = el.clientHeight
    if (!cw || !ch) return
    const PAD = 28
    const { w, h } = layout.size
    const kFit = Math.min((cw - PAD * 2) / w, (ch - PAD * 2) / h)
    const k = Math.min(1, Math.max(0.35, kFit))
    const x = w * k <= cw - PAD ? (cw - w * k) / 2 : PAD
    const y = h * k <= ch - PAD ? (ch - h * k) / 2 : PAD
    setView({ x, y, k })
  }, [layout.size])
  fitViewRef.current = fitView
  // Auto-fit only when the FRAMING actually changes — the workflow shown, its
  // orientation, or the laid-out size — NOT on every `spec` object swap. Editing
  // a node's settings hands us a new draft spec (hence a new `layout` object)
  // with identical geometry; re-fitting there would discard the pan/zoom the
  // user set while inspecting and snap the graph back to the default view.
  useEffect(() => {
    fitViewRef.current()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutKey, orientation, Math.round(layout.size.w), Math.round(layout.size.h)])

  // Drag overrides on top of the computed layout.
  const stageRects = useMemo(() => {
    const out: Record<string, WfRect> = {}
    for (const [id, r] of Object.entries(layout.stageRects)) {
      const ov = posOverride[id]
      out[id] = ov ? { ...r, x: ov.x, y: ov.y } : r
    }
    return out
  }, [layout.stageRects, posOverride])
  const nodeRects = useMemo(() => {
    const out: Record<string, WfRect> = {}
    for (const [id, r] of Object.entries(layout.nodeRects)) {
      const ov = posOverride[id]
      out[id] = ov ? { ...r, x: ov.x, y: ov.y } : r
    }
    return out
  }, [layout.nodeRects, posOverride])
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
  // Glide the pan (x/y only — zoom is left untouched) from where we are to a
  // target, easing out. Any concurrent pan/zoom cancels it, so it never fights
  // the user's own gesture.
  const animateViewTo = useCallback((tx: number, ty: number) => {
    cancelPanAnim()
    const start = { x: viewRef.current.x, y: viewRef.current.y }
    const t0 = performance.now()
    const DUR = 340
    const ease = (p: number) => 1 - Math.pow(1 - p, 3)
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / DUR)
      const e = ease(p)
      setView((v) => ({ ...v, x: start.x + (tx - start.x) * e, y: start.y + (ty - start.y) * e }))
      panAnimRef.current = p < 1 ? requestAnimationFrame(step) : null
    }
    panAnimRef.current = requestAnimationFrame(step)
  }, [cancelPanAnim])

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
    animateViewTo(cw / 2 - wx * v.k, ch / 2 - wy * v.k)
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
      setPosOverride((o) => ({ ...o, [id]: { x: d.bx + dx, y: d.by + dy } }))
    },
    onPointerUp: (e: ReactPointerEvent) => {
      const d = dragRef.current
      dragRef.current = null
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
  const tagHandlers = (seg: Seg) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      e.stopPropagation()
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      tagDragRef.current = {
        key: seg.key, sx: e.clientX, sy: e.clientY,
        span: seg.bend?.span ?? 0,
        startFrac: bendFracs[seg.key] ?? 0.5,
        startOff: labelOffsets[seg.key] ?? restOffsets[seg.key] ?? 0,
        bendable: !!seg.bend && Math.abs(seg.bend.span) > 1,
        moved: false,
      }
      setActiveTag(seg.key)
    },
    onPointerMove: (e: ReactPointerEvent) => {
      const d = tagDragRef.current
      if (!d || d.key !== seg.key) return
      const dx = (e.clientX - d.sx) / view.k
      const dy = (e.clientY - d.sy) / view.k
      if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true
      const primary = verticalPrimary ? dy : dx   // flow axis → bend
      const perp = verticalPrimary ? dx : dy       // side axis → lift
      if (d.bendable) {
        const next = Math.max(0.1, Math.min(0.9, d.startFrac + primary / d.span))
        setBendFracs((p) => ({ ...p, [seg.key]: next }))
      }
      let off = Math.max(-400, Math.min(400, d.startOff + perp))
      if (Math.abs(off) <= 3) off = 0   // snap back onto the line
      setLabelOffsets((p) => ({ ...p, [seg.key]: off }))
    },
    onPointerUp: (e: ReactPointerEvent) => {
      const moved = tagDragRef.current?.moved
      tagDragRef.current = null
      setActiveTag(null)
      try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId) } catch { /* noop */ }
      if (moved) emitOverrides()
    },
    onPointerCancel: (e: ReactPointerEvent) => {
      const moved = tagDragRef.current?.moved
      tagDragRef.current = null
      setActiveTag(null)
      try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId) } catch { /* noop */ }
      if (moved) emitOverrides()
    },
  })

  // -- segments (hub routing) ------------------------------------------------
  const verticalPrimary = orientation === 'vertical'

  const segments = useMemo<Seg[]>(() => {
    const allRects = [...Object.values(stageRects), ...Object.values(nodeRects)]
    const obstacles = verticalPrimary ? allRects.map(swapRect) : allRects.map(rectObstacle)
    // `exclude` is always [the source's card, the target's card], in that order.
    // They come OUT of the obstacle list — the line has to land on their ports,
    // so it must not be detoured around them — and go straight back IN through
    // the router's fromRect/toRect channel, which is what lets it keep the line
    // clear of their bodies. Dropping them on the floor at this exact point is
    // the reason an untagged fan-out segment could bend through its own hub.
    const endRects = (exclude: WfRect[]): { fromRect?: Obstacle; toRect?: Obstacle } => {
      const as = verticalPrimary ? swapEndRect : endRect
      return { fromRect: exclude[0] && as(exclude[0]), toRect: exclude[1] && as(exclude[1]) }
    }
    const route = (from: Pt, to: Pt, exclude: WfRect[], bendKey?: string): string => {
      const ex = new Set(exclude.map((r) => (verticalPrimary ? swapRect(r) : rectObstacle(r))
      ).map((o) => `${o.x0},${o.y0}`))
      const obs = obstacles.filter((o) => !ex.has(`${o.x0},${o.y0}`))
      // A dragged tag pins its edge's elbow via bendFrac (buildEdgePath routes
      // in swapped space for the vertical layout, so the same frac drives the
      // flow-axis jog either way).
      const bendFrac = bendKey ? bendFracs[bendKey] : undefined
      const ends = endRects(exclude)
      return verticalPrimary
        ? buildEdgePath(swap(from), swap(to), { obstacles: obs, bendFrac, ...ends })
        : buildEdgePath(from, to, { obstacles: obs, bendFrac, ...ends })
    }
    // Flow-axis span of a segment (the axis a bend-drag moves along).
    const flowSpan = (from: Pt, to: Pt) => (verticalPrimary ? to.y - from.y : to.x - from.x)
    // Bend metadata for a labelled, bend-capable segment: its key, span, and its
    // ELBOW anchor — the real jog point buildEdgePath routes to (detours
    // included), the same routing (obstacles minus the endpoint cards, live
    // bendFrac) as the drawn edge. The tag RIDES this, so it's always on the line
    // and there is no separate resting spot to jump from (design's PipeEdge model).
    const bendMeta = (from: Pt, to: Pt, key: string, exclude: WfRect[]) => {
      const ex = new Set(exclude.map((r) => (verticalPrimary ? swapRect(r) : rectObstacle(r))).map((o) => `${o.x0},${o.y0}`))
      const obs = obstacles.filter((o) => !ex.has(`${o.x0},${o.y0}`))
      const out: { anchor: Pt; jog?: { y0: number; y1: number } } = { anchor: { x: 0, y: 0 } }
      const ends = endRects(exclude)
      if (verticalPrimary) buildEdgePath(swap(from), swap(to), { obstacles: obs, bendFrac: bendFracs[key], out, ...ends })
      else buildEdgePath(from, to, { obstacles: obs, bendFrac: bendFracs[key], out, ...ends })
      const anchor = verticalPrimary ? swap(out.anchor) : out.anchor // un-swap to world
      // Cross-axis span of the vertical JOG the anchor sits on (world coords: x
      // for the vertical layout, y for horizontal) — so a lifted tag's leader can
      // be clipped to where it LEAVES the collinear jog instead of doubling it.
      // Present ONLY when the routed edge is orthogonal (buildEdgePath reports
      // out.jog). A CURVE / straight / backward edge has no such segment — the
      // anchor is a lone on-line point — so cross is undefined and the leader runs
      // straight to it, else it clamps short and the tag floats off the curve.
      const cross: [number, number] | undefined = !out.jog
        ? undefined
        : verticalPrimary
          ? [Math.min(from.x, to.x), Math.max(from.x, to.x)]
          : [Math.min(from.y, to.y), Math.max(from.y, to.y)]
      return { key, span: flowSpan(from, to), anchor, cross }
    }
    const sideCoord = (id: string) => {
      const r = nodeRects[id]
      if (!r) return 0
      return verticalPrimary ? r.x : r.y
    }
    const stageOf = (nodeId: string) => nodeById[nodeId]?.stageId

    // Classify edges + build hub anchor orderings.
    const intra: typeof spec.edges = []
    const cross: typeof spec.edges = []
    for (const e of spec.edges) {
      const sa = stageOf(e.from)
      const sb = stageOf(e.to)
      if (!sa || !sb || !nodeRects[e.from] || !nodeRects[e.to]) continue
      if (sa === sb || spec.presentation?.clips?.some(c => c.edgeIds.includes(e.id))) intra.push(e)
      else cross.push(e)
    }
    // hub inbound: cross edges grouped by TARGET stage, ordered by source side pos
    const inbound = new Map<string, typeof spec.edges>()
    for (const e of cross) {
      const t = stageOf(e.to)!
      const arr = inbound.get(t) ?? []
      arr.push(e)
      inbound.set(t, arr)
    }
    for (const arr of inbound.values()) arr.sort((a, b) => sideCoord(a.from) - sideCoord(b.from))
    // hub outbound: cross deliveries + dispatch fans for source members,
    // grouped by stage, ordered by target side pos
    type Out = { targetId: string; edge?: (typeof spec.edges)[number] }
    const outbound = new Map<string, Out[]>()
    for (const e of cross) {
      const t = stageOf(e.to)!
      const arr = outbound.get(t) ?? []
      arr.push({ targetId: e.to, edge: e })
      outbound.set(t, arr)
    }
    const hasIncoming = new Set(spec.edges.map((e) => e.to))
    for (const n of spec.nodes) {
      if (!hasIncoming.has(n.id) && nodeRects[n.id]) {
        const arr = outbound.get(n.stageId) ?? []
        arr.push({ targetId: n.id })
        outbound.set(n.stageId, arr)
      }
    }
    for (const arr of outbound.values()) arr.sort((a, b) => sideCoord(a.targetId) - sideCoord(b.targetId))

    const memberIn = (id: string, port?: string): Pt => {
      const n = nodeById[id]
      const ins = nodeInputs(n)
      const i = Math.max(0, ins.findIndex((p) => p.name === (port ?? 'in')))
      return portAnchor(nodeRects[id], 'in', i, ins.length, orientation)
    }
    const memberOut = (id: string, port?: string): Pt => {
      const n = nodeById[id]
      const outs = nodeOutputs(n)
      const i = Math.max(0, outs.findIndex((p) => p.name === (port ?? 'out')))
      return portAnchor(nodeRects[id], 'out', i, outs.length, orientation)
    }
    // Edge pills carry DATA TYPES only — port NAMES are labeled at the node
    // face (see the port-marker layer), so parallel port fans don't fight
    // over pill space.
    const outLabel = (e: (typeof spec.edges)[number]): string | null => {
      const outs = nodeOutputs(nodeById[e.from])
      const p = outs.find((x) => x.name === (e.fromPort ?? 'out')) ?? outs[0]
      return p && p.type !== 'artifact' ? p.type : null
    }
    // Which port-dot kind a member arrival lands on — a `collect` input dot
    // wears a second ring, so its arrow must pull back further.
    const arriveDot = (id: string, port?: string): 'normal' | 'collect' => {
      const ins = nodeInputs(nodeById[id])
      const p = ins.find((x) => x.name === (port ?? 'in')) ?? ins[0]
      return p?.collect === true ? 'collect' : 'normal'
    }

    const segs: Seg[] = []

    // Flow-coordinate helpers: f = flow axis (y vertical / x horizontal),
    // s = side axis. Face-aware hub routing is written once in flow space.
    interface FlowPt { s: number; f: number }
    const toF = (p: Pt): FlowPt => (verticalPrimary ? { s: p.x, f: p.y } : { s: p.y, f: p.x })
    const toR = (q: FlowPt): Pt => (verticalPrimary ? { x: q.s, y: q.f } : { x: q.f, y: q.s })
    const frect = (r: WfRect) => (verticalPrimary
      ? { sMin: r.x, sMax: r.x + r.w, fMin: r.y, fMax: r.y + r.h }
      : { sMin: r.y, sMax: r.y + r.h, fMin: r.x, fMax: r.x + r.w })
    const rp = (pts: FlowPt[]) => roundedPath(pts.map(toR))

    // Intra-stage data edges: direct member → member (flow-face ports).
    for (const e of intra) {
      const from = memberOut(e.from, e.fromPort)
      const to = memberIn(e.to, e.toPort)
      const via = spec.presentation?.clips?.filter(c => c.edgeIds.includes(e.id)) ?? []
      segs.push({
        key: e.id, to,
        d: via.length ? cablePath(from, to, via, e.id, orientation) : route(from, to, [nodeRects[e.from], nodeRects[e.to]], e.id),
        flow: edgeFlowFromStates(statusByNodeId?.[e.from], statusByNodeId?.[e.to]),
        hotIds: [e.from, e.to],
        label: outLabel(e), labelPos: null,
        swapped: !via.length && verticalPrimary, arrow: 'flow',
        bend: via.length ? undefined : bendMeta(from, to, e.id, [nodeRects[e.from], nodeRects[e.to]]),
        toDot: arriveDot(e.to, e.toPort),
      })
    }

    // ── hub segments with intelligent face selection ──
    // Convergence (member → hub): ≤3 segments use the hub's flow face;
    // beyond that, the outermost pairs peel onto the LEFT/RIGHT side faces
    // (wrapping around the near corner when the source sits over the hub).
    for (const [t, edges] of inbound) {
      const H = frect(stageRects[t])
      const items = edges
        .map((e) => ({ e, P: memberOut(e.from, e.fromPort) }))
        .sort((a, b) => toF(a.P).s - toF(b.P).s)
      const faces: ('left' | 'right' | 'flow')[] = Array(items.length).fill('flow')
      let lo = 0
      let hi = items.length - 1
      while (hi - lo + 1 > 3) { faces[lo++] = 'left'; faces[hi--] = 'right' }
      const groups = { left: [] as number[], flow: [] as number[], right: [] as number[] }
      items.forEach((_, i) => groups[faces[i]].push(i))
      const fLen = H.fMax - H.fMin

      // Dedupe pills: a bundle of parallel segments from the same source
      // carrying the same type gets ONE pill, on the bundle's middle segment.
      const labelKeep = new Map<number, string>()
      {
        const byBundle = new Map<string, number[]>()
        items.forEach(({ e }, i) => {
          const label = outLabel(e)
          if (!label) return
          const k = `${e.from}|${label}`
          const arr = byBundle.get(k) ?? []
          arr.push(i)
          byBundle.set(k, arr)
        })
        for (const [k, idxs] of byBundle) {
          labelKeep.set(idxs[Math.floor(idxs.length / 2)], k.split('|')[1])
        }
      }

      items.forEach(({ e, P }, i) => {
        const flow = edgeFlowFromStates(statusByNodeId?.[e.from], statusByNodeId?.[e.to])
        const face = faces[i]
        const base = {
          key: `${e.id}#up`, flow,
          hotIds: [e.from, e.to, t],
          label: labelKeep.get(i) ?? null, labelPos: null,
        }
        if (face === 'flow') {
          const gi = groups.flow.indexOf(i)
          const to = portAnchor(stageRects[t], 'in', gi, Math.max(1, groups.flow.length), orientation)
          segs.push({
            ...base, to,
            d: route(P, to, [nodeRects[e.from], stageRects[t]], base.key),
            swapped: verticalPrimary, arrow: 'flow',
            bend: bendMeta(P, to, base.key, [nodeRects[e.from], stageRects[t]]),
          })
        } else {
          const g = groups[face]
          const gi = g.indexOf(i)
          // Side faces are PARTITIONED: inbound anchors on the upstream half,
          // outbound on the downstream half — arriving arrows never sit on
          // departing lines.
          const fLo = H.fMin + 10
          const fHi = H.fMin + fLen / 2 - 6
          const fA = g.length === 1
            ? (fLo + fHi) / 2
            : fLo + gi * ((fHi - fLo) / (g.length - 1))
          const sEdge = face === 'left' ? H.sMin : H.sMax
          const p0 = toF(P)
          const onThatSide = face === 'left' ? p0.s < H.sMin - 8 : p0.s > H.sMax + 8
          const lane = 28 + gi * 16
          const outward = face === 'left' ? H.sMin - lane : H.sMax + lane
          const pts: FlowPt[] = onThatSide
            ? [p0, { s: p0.s, f: fA }, { s: sEdge, f: fA }]
            : [
                p0,
                { s: p0.s, f: H.fMin - 24 - gi * 12 },
                { s: outward, f: H.fMin - 24 - gi * 12 },
                { s: outward, f: fA },
                { s: sEdge, f: fA },
              ]
          segs.push({
            ...base, to: toR({ s: sEdge, f: fA }),
            d: rp(pts),
            swapped: false, arrow: face === 'left' ? 's+' : 's-',
          })
        }
      })
    }

    // Fan-out (hub → member): deliveries of cross-stage edges + dispatch
    // fans for source members. Targets clearly to the side leave from the
    // hub's side face with a clean L; aligned targets use the flow face.
    for (const [t, outs] of outbound) {
      const H = frect(stageRects[t])
      const items = outs
        .map((o) => ({ ...o, T: memberIn(o.targetId, o.edge?.toPort) }))
        .sort((a, b) => toF(a.T).s - toF(b.T).s)
      const faceOf = (T: Pt): 'left' | 'right' | 'flow' => {
        const s = toF(T).s
        if (s < H.sMin - 8) return 'left'
        if (s > H.sMax + 8) return 'right'
        return 'flow'
      }
      const groups = { left: [] as number[], flow: [] as number[], right: [] as number[] }
      items.forEach(({ T }, i) => groups[faceOf(T)].push(i))
      const fLen = H.fMax - H.fMin

      items.forEach(({ targetId, edge, T }, i) => {
        const flow = edge
          ? edgeFlowFromStates(statusByNodeId?.[edge.from], statusByNodeId?.[targetId])
          : fanFlow(statusByNodeId?.[targetId])
        const face = faceOf(T)
        const base = {
          key: edge ? `${edge.id}#dn` : `fan-${t}-${targetId}`,
          flow, to: T,
          hotIds: edge ? [edge.from, targetId, t] : [t, targetId],
          label: null, labelPos: null,
          toDot: arriveDot(targetId, edge?.toPort) as 'normal' | 'collect',
        }
        // Target's INPUT face isn't forward of the stage's out edge (dragged
        // beside/behind it): the forward-only side/flow branches below would run
        // the line INTO the card body instead of onto the input dot. Route port
        // → port straight through buildEdgePath, which reaches the dot from the
        // correct side and loops with an inverted-S when it sits behind.
        //
        // This is the exact segment class Ge's "connector bends through the
        // starting node" report was about, and the reason a tag was never the
        // cause: `label` is hardcoded null just above, so no pill is rendered,
        // so the `bendKey` passed here can never be populated — `bendFracs` is
        // written only by a tag drag. The segment is permanently pinned at
        // bendFrac 0.5 with no user recourse, which is why the fix had to be in
        // the geometry (the endpoint rects the router now receives) rather than
        // in the interaction. The key is left in place so the segment starts
        // working the day it grows a pill.
        if (toF(T).f < H.fMax) {
          const from = portAnchor(stageRects[t], 'out', 0, 1, orientation)
          segs.push({
            ...base,
            d: route(from, T, [stageRects[t], nodeRects[targetId]], base.key),
            swapped: verticalPrimary, arrow: 'flow',
          })
          return
        }
        if (face === 'flow') {
          const gi = groups.flow.indexOf(i)
          const from = portAnchor(stageRects[t], 'out', gi, Math.max(1, groups.flow.length), orientation)
          segs.push({
            ...base,
            d: route(from, T, [stageRects[t], nodeRects[targetId]]),
            swapped: verticalPrimary, arrow: 'flow',
          })
        } else {
          const g = groups[face]
          const gi = g.indexOf(i)
          // Downstream half of the side face (inbound owns the upstream half).
          const fLo = H.fMin + fLen / 2 + 6
          const fHi = H.fMax - 10
          const fA = g.length === 1
            ? (fLo + fHi) / 2
            : fLo + gi * ((fHi - fLo) / (g.length - 1))
          const sEdge = face === 'left' ? H.sMin : H.sMax
          const t0 = toF(T)
          segs.push({
            ...base,
            d: rp([{ s: sEdge, f: fA }, { s: t0.s, f: fA }, t0]),
            swapped: false, arrow: 'flow',
          })
        }
      })
    }

    // Spine stage → stage, only where no member path connects them.
    for (let i = 0; i + 1 < spec.stages.length; i++) {
      const a = spec.stages[i]
      const b = spec.stages[i + 1]
      const aEmpty = (membersByStage.get(a.id) ?? 0) === 0
      const bHasInbound = (inbound.get(b.id) ?? []).length > 0
      if (!aEmpty && bHasInbound) continue
      const ra = stageRects[a.id]
      const rb = stageRects[b.id]
      if (!ra || !rb) continue
      const from = orientation === 'vertical'
        ? { x: ra.x + ra.w / 2, y: ra.y + ra.h }
        : { x: ra.x + ra.w, y: ra.y + ra.h / 2 }
      const to = orientation === 'vertical'
        ? { x: rb.x + rb.w / 2, y: rb.y }
        : { x: rb.x, y: rb.y + rb.h / 2 }
      segs.push({
        key: `spine-${a.id}`, to,
        d: route(from, to, [ra, rb]),
        flow: 'idle', hotIds: [a.id, b.id],
        label: null, labelPos: null, spine: true,
        swapped: verticalPrimary, arrow: 'flow',
      })
    }

    return segs
  }, [spec, stageRects, nodeRects, nodeById, membersByStage, statusByNodeId, orientation, verticalPrimary, bendFracs])

  // One-time card-avoidance: the initial perpendicular LIFT for each labeled tag
  // (bend-capable and hub-side alike) so none spawn on top of a card. Computed
  // ONCE per layout (spec / orientation) and then FROZEN — NOT recomputed on a
  // node drag, so moving a card never reshuffles the other tags. It seeds the
  // same `labelOffsets` the across-drag uses, so a lifted tag rides its live
  // anchor through drags/rebends and grabbing it never teleports it.
  const restOffsets = useMemo(() => {
    const grow = (r: WfRect): WfRect => ({ x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12 })
    const avoid: Rect[] = [
      ...Object.values(stageRects).map(grow),
      ...Object.values(nodeRects).map(grow),
      ...layout.agentRects.map(grow),
    ]
    const taken: Rect[] = []
    const axis: 'x' | 'y' = verticalPrimary ? 'x' : 'y' // the edge's side axis
    const offs: Record<string, number> = {}
    for (const s of segments) {
      if (!s.label) continue
      const anchor = s.bend ? s.bend.anchor : labelAnchor(s.d, [], { swapped: s.swapped }).pt
      const { off, box } = clearOffset(anchor, s.label.length * 5.6 + 14, 16, avoid, taken, axis)
      taken.push(box)
      offs[s.key] = off
    }
    return offs
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init-only: frozen
    // per layout, NOT recomputed on node drag (that would reshuffle siblings).
  }, [spec, orientation])

  // Resting on-line anchor for each labeled tag: the live elbow for bend-capable
  // segments (tracks the routed jog/detour and rebends), else the deterministic
  // longest-segment midpoint for hand-routed hub side faces. No card-avoidance
  // search here — restOffsets froze the perpendicular lift — so node drags move
  // the tag with its line instead of reshuffling siblings.
  const labeledSegments = useMemo(() => {
    return segments.map((s) => {
      if (!s.label) return s
      const labelPos = s.bend ? s.bend.anchor : labelAnchor(s.d, [], { swapped: s.swapped }).pt
      return { ...s, labelPos }
    })
  }, [segments])

  // Selection highlight colour = the selected node's own run-state colour (a
  // stage, or an idle / not-yet-run node, reads as neutral muted), so a
  // highlighted node's border + its edges match its state — never a fixed
  // accent. Mirrors PipelineGraph's status-driven selection.
  const selColor = selected
    ? (WF_STATE_COLOR[statusByNodeId?.[selected] ?? 'idle'] ?? 'var(--color-uikit-muted)')
    : 'var(--color-uikit-accent)'

  // Paint order: a highlighted (hot) segment must sit ABOVE the dimmed ones, or
  // an overlapping neighbour drawn later occludes it (SVG paints in document
  // order). Stable-sort hot segments to the end so they render last; only
  // reorders while something is selected/held. Mirrors the same fix in the edge
  // layer of PipelineGraph.
  const isSegHot = (s: (typeof labeledSegments)[number]) =>
    (!!selectedWire && s.key.replace(/#(up|dn)$/, '') === selectedWire) ||
    (!!selected && s.hotIds.includes(selected)) ||
    (!!activeTag && s.key.replace(/#(up|dn)$/, '') === activeTag.replace(/#(up|dn)$/, ''))
  const orderedSegments =
    selected || activeTag || selectedWire
      ? [...labeledSegments].sort((a, b) => (isSegHot(a) ? 1 : 0) - (isSegHot(b) ? 1 : 0))
      : labeledSegments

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
          {orderedSegments.map((s) => {
            const flowSpec = FLOW[s.flow]
            // Hot when a selected node is an endpoint, OR the held tag sits on
            // this segment (press-and-hold a tag to trace its edge) — the same
            // highlight in both cases: thicker + full colour, the rest faded.
            const selHot = !!selected && s.hotIds.includes(selected)
            // Match the whole edge, not just the one segment the tag sits on: a
            // cross-stage edge is a `#up` (convergence) + `#dn` (fan-out) pair.
            const tagHot = !!activeTag
              && s.key.replace(/#(up|dn)$/, '') === activeTag.replace(/#(up|dn)$/, '')
            const wireId = s.key.replace(/#(up|dn)$/, '')
            const wireHot = !!selectedWire && selectedWire === wireId
            const hot = selHot || tagHot || wireHot
            const dim = (!!selected || !!activeTag) && !hot
            // SOLID colours only — never opacity — so overlapping lines can't
            // stack up and darken. idle/spine edges use the design's warm grey
            // (--edge-idle); a dimmed edge is a solid pale tint of its own colour
            // (mixed toward the canvas, not made translucent).
            const idleGrey = 'var(--color-uikit-edge-idle)'
            const baseColor = s.spine || s.flow === 'idle' ? idleGrey : flowSpec.color
            // A node selection highlights in the node's status colour (selColor);
            // a tag hold highlights its edge in the edge's OWN colour, deepened —
            // idle / spine greys go to muted (the faint idle grey wouldn't read as
            // highlighted), exactly the shade an idle-node selection uses.
            const hotColor = s.spine || s.flow === 'idle' ? 'var(--color-uikit-muted)' : flowSpec.color
            const stroke = selHot
              ? selColor
              : tagHot || wireHot
                ? hotColor
                : dim
                  ? `color-mix(in srgb, ${baseColor} 45%, var(--color-uikit-panel))`
                  : baseColor
            // One thin weight across states, kept below the 1.5px card border so
            // border and connectors read consistently (border slightly heavier).
            const width = hot ? 1.5 : s.spine ? 1.3 : Math.min(flowSpec.width, 1.4)
            const anim = s.flow === 'running' ? 'wf-edge-flow' : s.flow === 'queued' ? 'wf-edge-queued' : undefined
            // Arrowhead by seg direction: along the flow axis, or ±side axis
            // (hub side-face arrivals). Resolved per orientation.
            const dir = s.arrow === 'flow'
              ? (verticalPrimary ? 'down' : 'right')
              : verticalPrimary
                ? (s.arrow === 's+' ? 'right' : 'left')
                : (s.arrow === 's+' ? 'down' : 'up')
            // Pull the arrowhead back just enough to clear the port dot it
            // arrives at — hugging a plain dot (outer edge ~3px) and clearing a
            // collect dot's wider second ring (~6.5px). Stage/spine arrivals
            // have no dot, so the arrow hugs the card edge (GAP 0).
            const GAP = s.toDot === 'collect' ? 7.5 : s.toDot === 'normal' ? 4 : 0
            const tx = s.to.x + (dir === 'right' ? -GAP : dir === 'left' ? GAP : 0)
            const ty = s.to.y + (dir === 'down' ? -GAP : dir === 'up' ? GAP : 0)
            const head =
              dir === 'down' ? `M ${tx - 4} ${ty - 6} L ${tx} ${ty} L ${tx + 4} ${ty - 6}`
              : dir === 'up' ? `M ${tx - 4} ${ty + 6} L ${tx} ${ty} L ${tx + 4} ${ty + 6}`
              : dir === 'right' ? `M ${tx - 6} ${ty - 4} L ${tx} ${ty} L ${tx - 6} ${ty + 4}`
              : `M ${tx + 6} ${ty - 4} L ${tx} ${ty} L ${tx + 6} ${ty + 4}`
            return (
              <g key={s.key} data-wire-id={wireIds.has(wireId) ? wireId : undefined} data-wire-state={s.flow}>
                <g transform={s.swapped ? 'matrix(0,1,1,0,0,0)' : undefined}>
                  {(onClipsChange || clips.length > 0) && wireIds.has(wireId) && <path
                    data-node="" d={s.d} fill="none" stroke="transparent" strokeWidth={9} pointerEvents="stroke"
                    onClick={e=>{ e.stopPropagation();setSelectedWire(wireId);setActiveClip(clips.find(c=>c.edgeIds.includes(wireId))?.id ?? '') }} />}
                  <path
                    d={s.d} fill="none" stroke={stroke} strokeWidth={width}
                    strokeLinecap="round" strokeDasharray={s.spine ? undefined : flowSpec.dash}
                    className={hot || s.spine ? undefined : anim}
                  />
                </g>
                <path d={head} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )
          })}

          {/* Tag leaders — a straight dashed line from a lifted tag back to the
              point on its edge it annotates (design's displaced-label leader).
              World coords (labelPos is already un-swapped), tinted to the edge. */}
          {labeledSegments.map((s) => {
            const off = labelOffsets[s.key] ?? restOffsets[s.key] ?? 0
            if (!s.label || !s.labelPos || Math.abs(off) <= 0.5) return null
            // labelPos IS the on-line anchor (the elbow for bendable tags, the
            // auto-placed point otherwise); the leader bridges it to the tag.
            const anchor = s.labelPos
            const lx = anchor.x + (verticalPrimary ? off : 0)
            const ly = anchor.y + (verticalPrimary ? 0 : off)
            // The lift is along the jog's own axis, so the leader would run
            // collinear with (and double) the jog. Start it where it LEAVES the
            // jog (bend.cross) instead; hidden entirely while the tag is still
            // within the jog span (the opaque tag box covers it).
            let sx = anchor.x
            let sy = anchor.y
            if (s.bend?.cross) {
              const [c0, c1] = s.bend.cross
              if (verticalPrimary) sx = lx < c0 ? c0 : lx > c1 ? c1 : lx
              else sy = ly < c0 ? c0 : ly > c1 ? c1 : ly
            }
            if (Math.abs(lx - sx) <= 0.5 && Math.abs(ly - sy) <= 0.5) return null
            const hot = !!selected && s.hotIds.includes(selected)
            const active = activeTag === s.key
            const color = hot ? selColor : FLOW[s.flow].color
            return (
              <line
                key={`lead-${s.key}`}
                x1={sx} y1={sy} x2={lx} y2={ly}
                stroke={color} strokeWidth={active ? 1.2 : 0.8}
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
          const parentOv = posOverride[a.nodeId]
          const base = layout.nodeRects[a.nodeId]
          const dx = parentOv && base ? parentOv.x - base.x : 0
          const dy = parentOv && base ? parentOv.y - base.y : 0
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
            <StageNode
              key={s.id}
              stage={s}
              memberCount={membersByStage.get(s.id) ?? 0}
              doneCount={statusByNodeId ? (doneByStage.get(s.id) ?? 0) : undefined}
              pos={{ x: r.x, y: r.y }}
              selected={selected === s.id}
              // Never dim non-selected nodes — selection reads via the status
              // border + shadow (PipelineGraph parity); only edges/tags fade.
              dimmed={false}
              {...cardHandlers(s.id, r)}
            />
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
          switch (n.kind) {
            case 'compute': return <ComputeNodeCard key={n.id} node={n} dispatchMeta={dispatchMeta} {...common} />
            case 'uda': return <UdaNodeCard key={n.id} node={n} {...common} />
            case 'sampler': return <SamplerNodeCard key={n.id} node={n} {...common} />
            case 'control': return <ControlNodeCard key={n.id} node={n} {...common} />
          }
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
            <span key={`ports-${n.id}`}>
              {ins.map((p, i) => marker(p, i, ins.length, 'in'))}
              {outs.map((p, i) => marker(p, i, outs.length, 'out'))}
            </span>
          )
        })}

        {/* Connector tag pills — auto-placed on the routed path, then draggable:
            along the flow axis to rebend the edge, across it to lift onto a
            leader. Styled to the design's edge label (panel fill, 1px flow-colour
            border, rx3, faint drop shadow, mono 9/600/.04em text in the flow
            colour). */}
        {labeledSegments.map((s) => {
          if (!s.label || !s.labelPos) return null
          const off = labelOffsets[s.key] ?? restOffsets[s.key] ?? 0
          // The tag rides labelPos (the live elbow for bendable tags): the same
          // point at rest and while dragged, so grabbing it never teleports.
          const base = s.labelPos
          const left = base.x + (verticalPrimary ? off : 0)
          const top = base.y + (verticalPrimary ? 0 : off)
          const hot = !!selected && s.hotIds.includes(selected)
          const active = activeTag === s.key
          const color = hot ? selColor : FLOW[s.flow].color
          // Idle (unexecuted) edges use --edge-idle: fine as a thin line on the
          // canvas, but too faint as filled-pill text/border on the dark panel
          // (~1.5:1). Read the pill in the muted token instead — legible in both
          // themes — while the edge line + leader keep their quiet idle grey.
          const tagColor = !hot && s.flow === 'idle' ? 'var(--color-uikit-muted)' : color
          return (
            <span
              key={`tag-${s.key}`}
              {...tagHandlers(s)}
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
              {s.label}
            </span>
          )
        })}
      </div>

      {showControls && (onClipsChange || clips.length>0) && spec.edges.length>=2 && <CableClipTools
        key={String(activeClip) + '/' + (clips.find(c=>c.id===activeClip)?.edgeIds.join(',')??'')}
        active={activeClip} setActive={id=>{setActiveClip(id);if(id===null)setSelectedWire(null)}} edges={spec.edges} clips={clips}
        selected={selectedWire} wireState={selectedWire ? segments.find(s => s.key.replace(/#(up|dn)$/, '') === selectedWire)?.flow : undefined} setSelected={setSelectedWire} onChange={onClipsChange} newPosition={()=>{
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
const LEGEND_FLOWS: EdgeFlow[] = ['running', 'ok', 'queued', 'idle']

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
      {LEGEND_FLOWS.map((f) => {
        const s = FLOW[f]
        return (
          <span key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <svg width="22" height="8" viewBox="0 0 22 8">
              <line x1="1" y1="4" x2="21" y2="4" stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} strokeLinecap="round" />
            </svg>
            <span style={{ color: s.color, opacity: 0.9 }}>{s.label}</span>
          </span>
        )
      })}
    </div>
  )
}
