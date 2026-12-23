import { memo, type ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { TreeBranchGuides } from '../TreeView/TreeBranchGuides'
import type { TreeDataItemWithMeta } from '../TreeView/types'
import type { SignalNode } from './signalTree'
import type { SignalRange } from './signals'
import { SignalStrip } from './SignalStrip'

const tick = (v: number) => String(+v.toPrecision(3)).replace('-', '−')
const bounds = ([lo, hi]: SignalRange, unit?: string) =>
  tick(lo) + ' … ' + tick(hi) + (unit ? ' ' + unit : '')

type Props = {
  node: TreeDataItemWithMeta<SignalNode>
  last: ReadonlySet<string>
  expanded: boolean
  toggle: (id: string) => void
  highlight: (text: string, id: string) => ReactNode
  at: number
  duration: number
  selection?: string
  onAxis: (id: string, axis: string) => void
  readings: boolean
}

/** The event and sample views share a tree projection. This row keeps a
 * vector's axis picker and paired readings outside its disclosure button. */
export const SignalTreeRow = memo(function SignalTreeRow({
  node,
  last,
  expanded,
  toggle,
  highlight,
  at,
  duration,
  selection,
  onAxis,
  readings,
}: Props) {
  const { id, label, ancestors, range } = node
  const row = node.kind === 'group' ? undefined : node.row
  const axis = node.kind === 'axis' ? node.axis : undefined
  const opened =
    node.kind === 'group' || (node.kind === 'signal' && !!node.isCollapsible && expanded)
  const unit = node.kind === 'group' ? node.unit : node.row.unit
  const domain = range && bounds(range, unit)
  const title = [label, domain && 'Y · ' + domain, row?.topic, row?.targetTopic]
    .filter(Boolean)
    .join('\n')
  const long = axis != null ? label : (row?.topicLabel ?? label)
  const short = axis != null ? label : (row?.shortLabel ?? long)
  const name = (
    <span className="wf-name">
      <span className="wf-name-long">{highlight(long, id)}</span>
      <span className="wf-name-short">{highlight(short, id)}</span>
      {!opened && unit && <span className="wf-unit">{unit}</span>}
    </span>
  )
  const guides = ancestors.length > 0 && (
    <span className="wf-indent">
      <TreeBranchGuides
        step={12}
        ancestors={ancestors.slice(1).map((ancestor) => !last.has(ancestor.id))}
        isLast={node.isLast}
        branch
      />
    </span>
  )
  const head = (
    <>
      {guides}
      {node.isCollapsible ? (
        <button
          type="button"
          className="wf-disclosure"
          aria-expanded={expanded}
          aria-label={label}
          onKeyDownCapture={(e) => {
            if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
            e.preventDefault()
            e.stopPropagation()
            if ((e.key === 'ArrowRight') !== expanded) toggle(id)
          }}
          onClick={() => toggle(id)}
        >
          {expanded ? (
            <ChevronDown size={14} aria-hidden />
          ) : (
            <ChevronRight size={14} aria-hidden />
          )}
          {name}
          {node.kind === 'group' && (
            <span className="wf-count">
              {node.matched != null && node.matched !== node.count && node.matched + '/'}
              {node.count}
            </span>
          )}
        </button>
      ) : (
        <>
          {row?.icon && axis == null && !ancestors.length && (
            <span className="wf-icon" aria-hidden>
              {row.icon}
            </span>
          )}
          {name}
        </>
      )}
    </>
  )
  const scale = domain && (
    <span className="wf-scale" aria-label={'Shared Y axis ' + domain}>
      {domain}
    </span>
  )
  if (node.kind === 'group')
    return (
      <div
        className="wf-branch"
        data-tree-row=""
        data-waterfall-group={node.group.id}
        title={title}
      >
        <div className="wf-rowhead">{head}</div>
        {scale}
      </div>
    )
  return (
    <SignalStrip
      row={node.row}
      axis={axis}
      range={node.range}
      head={head}
      title={title}
      expanded={opened}
      scale={scale}
      at={at}
      from={0}
      to={duration}
      readings={readings}
      selection={selection}
      onAxis={onAxis}
    />
  )
})
