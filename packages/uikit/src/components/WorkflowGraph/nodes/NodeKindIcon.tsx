import type { LucideIcon } from 'lucide-react'
import type { WorkflowNodeRunStateValue } from '../spec'
import { WF_STATE_COLOR } from './chrome'

/** A node's leading glyph: the kind's lucide icon carries the TYPE (shape), tinted
 *  by run STATUS (neutral muted when there's no run state) — so colour never
 *  encodes type. Sized to sit at the title's visual height and vertically centred
 *  with it (titleRowStyle centres the row). `color`/`size` override for the legend. */
export function NodeKindIcon({ icon: Icon, state, color, size = 13 }: {
  icon: LucideIcon
  state?: WorkflowNodeRunStateValue
  color?: string
  size?: number
}) {
  const c = color ?? (state ? WF_STATE_COLOR[state] : 'var(--color-uikit-muted)')
  return (
    <span style={{
      flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: c,
    }}>
      <Icon size={size} strokeWidth={2} />
    </span>
  )
}
