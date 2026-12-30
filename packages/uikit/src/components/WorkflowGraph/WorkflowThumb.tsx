import { useMemo } from 'react'
import { flowPath } from '../FlowGraph/geometry'
import { layoutWorkflow, type WfOrientation, type WfRect } from './layout'
import type { WorkflowSpec } from './spec'
import { WF_KIND_TOKEN } from './nodes/chrome'

// A static, non-interactive mini-render of a WorkflowSpec — the grid-card
// thumbnail twin of PipelineThumb. Reuses the real layout engine so the thumb
// is a faithful shrink of the canvas: stage hubs and members are the SAME
// PipeNode-identical card (panel fill + faint border + 7×7 kind dot + mono
// 12/600 name, distinguished only by the kind-dot colour, exactly like
// WorkflowCanvas), joined by the canvas's own routes in quiet idle grey (no
// ports, pills or states) — just enough to recognise a workflow's shape at card
// size.

const FONT = 12          // world-space node title size — matches the card (156×72)
const PANEL = 'var(--color-uikit-panel)'
// SAME shared thumbnail greys as PipelineThumb (both SOLID, no alpha): a node
// border a touch darker than the live faint, and a connector edge a hair darker.
const BORDER = 'color-mix(in srgb, var(--color-uikit-ink) 24%, var(--color-uikit-panel))'
const EDGE = 'color-mix(in srgb, var(--color-uikit-ink) 30%, var(--color-uikit-panel))'
const INK = 'var(--color-uikit-ink)'

const MAX_CHARS = 18
const truncate = (s: string) => (s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS - 1)}…` : s)

// A PipeNode-identical card: panel fill, faint border, 7×7 kind dot, mono name.
function NodeCard({ r, dot, title }: { r: WfRect; dot: string; title: string }) {
  const cy = r.y + r.h / 2
  return (
    <g>
      <rect
        x={r.x} y={r.y} width={r.w} height={r.h} rx={7}
        fill={PANEL} stroke={BORDER} strokeWidth={1} vectorEffect="non-scaling-stroke"
      />
      <rect x={r.x + 12} y={cy - 3.5} width={7} height={7} rx={2} fill={dot} />
      <text
        x={r.x + 26} y={cy}
        dominantBaseline="central"
        fontFamily="var(--font-uikit-mono)" fontSize={FONT} fontWeight={600}
        letterSpacing="-.005em" fill={INK}
      >
        {truncate(title)}
      </text>
    </g>
  )
}

export interface WorkflowThumbProps {
  spec: WorkflowSpec
  orientation?: WfOrientation
}

export function WorkflowThumb({ spec, orientation = 'horizontal' }: WorkflowThumbProps) {
  const layout = useMemo(() => layoutWorkflow(spec, orientation), [spec, orientation])

  if (spec.stages.length === 0) return null

  return (
    <svg
      viewBox={`0 0 ${layout.size.w} ${layout.size.h}`}
      preserveAspectRatio="xMidYMid meet"
      width="100%"
      height="100%"
      aria-hidden
      style={{ display: 'block', pointerEvents: 'none' }}
    >
      {/* connectors — the canvas's own routes; a dispatch stays dashed */}
      {layout.links.map((l) => (
        <path
          key={l.key} d={flowPath(layout.flow.routes[l.key])}
          fill="none" stroke={EDGE} strokeWidth={l.fan ? 0.5 : 0.6} strokeDasharray={l.fan ? '3 4' : undefined}
          vectorEffect="non-scaling-stroke"
        />
      ))}

      {/* stage hubs — PipeNode-identical card, stage kind dot */}
      {spec.stages.map((s) => {
        const r = layout.stageRects[s.id]
        if (!r) return null
        return <NodeCard key={s.id} r={r} dot={WF_KIND_TOKEN.stage} title={s.title} />
      })}

      {/* member nodes — same card, member kind dot */}
      {spec.nodes.map((n) => {
        const r = layout.nodeRects[n.id]
        if (!r) return null
        return <NodeCard key={n.id} r={r} dot={WF_KIND_TOKEN[n.kind]} title={n.title} />
      })}
    </svg>
  )
}
