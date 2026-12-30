import type { ReactNode } from 'react'
import type { FlowRect } from '@dreamlake/uikit'

/** A figure of plain cards. The connectors come in as children, below the cards. */
export function FlowFigure({ nodes, bounds, children, label }: {
  nodes: Record<string, FlowRect>
  bounds: FlowRect
  children: ReactNode
  label: string
}) {
  const pad = 20
  return (
    <svg
      role="img" aria-label={label}
      viewBox={`${bounds.x - pad} ${bounds.y - pad} ${bounds.w + 2 * pad} ${bounds.h + 2 * pad}`}
      style={{ display: 'block', width: '100%', height: '100%', background: 'var(--color-uikit-canvas-bg)' }}
    >
      {children}
      {Object.entries(nodes).map(([id, r]) => (
        <g key={id}>
          <rect
            x={r.x} y={r.y} width={r.w} height={r.h} rx={7}
            fill="var(--color-uikit-panel)" stroke="var(--color-uikit-faint)"
          />
          <text
            x={r.x + 12} y={r.y + r.h / 2} dominantBaseline="central"
            fontFamily="var(--font-uikit-mono)" fontSize={12} fontWeight={600} fill="var(--color-uikit-ink)"
          >
            {id}
          </text>
        </g>
      ))}
    </svg>
  )
}
