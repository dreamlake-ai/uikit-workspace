import { memo, useMemo, type CSSProperties, type ReactNode } from 'react'
import { NumberPair } from '../NumberPair'
import {
  nearestSample,
  ordinate,
  signalPath,
  type SignalRange,
  type WaterfallSignal,
} from './signals'

type StripProps = {
  expanded: boolean
  scale: ReactNode
  head: ReactNode
  title: string
  range: SignalRange
  axis?: number
  row: WaterfallSignal
  at: number
  from: number
  to: number
  readings: boolean
  selection?: string
  onAxis: (id: string, key: string) => void
}
function axisColor(i: number): CSSProperties {
  return { '--wf-axis': `var(--wf-c${i % 7})` } as CSSProperties
}

export const SignalStrip = memo(function SignalStrip({
  row,
  head,
  expanded,
  scale,
  title,
  range,
  axis,
  at,
  from,
  to,
  readings,
  selection,
  onAxis,
}: StripProps) {
  const { time, part, quantity, unit, topic } = row
  const axes = useMemo(() => (axis == null ? row.axes : [row.axes[axis]]), [row.axes, axis])
  const multi = axes.length > 1
  const shown = Math.max(
    0,
    axes.findIndex((a) => a.label === (selection ?? row.defaultAxis))
  )
  const chosen = axes[shown] ?? axes[0]
  const [lo, hi] = range
  const lines = useMemo(() => {
    if (expanded) return []
    const range: SignalRange = [lo, hi]
    const lines = axes.map((a) => ({
      value: signalPath(time, a.measured, [from, to], range),
      goal: a.target ? signalPath(time, a.target, [from, to], range) : null,
    }))
    return lines
  }, [expanded, row, axes, time, from, to, lo, hi])
  const index = nearestSample(time, at)
  const label = [part, quantity, axis != null ? chosen?.label : undefined]
    .filter(Boolean)
    .join(' · ')
  const readingLabel = [label, multi && chosen?.label, unit].filter(Boolean).join(' ')
  // Keep the same two outer elements when unfolding so the axis disclosure
  // retains keyboard focus and does not fall back to the document body.
  return (
    <div
      className={expanded ? 'wf-branch' : 'wf-strip'}
      data-tree-row=""
      data-waterfall-group={expanded ? row.id : undefined}
      data-waterfall-row={expanded ? undefined : row.id}
      data-axis-label={axis != null ? chosen?.label : undefined}
      role="group"
      aria-label={label}
    >
      <div
        className="wf-rowhead"
        data-waterfall-label={topic ?? row.id}
        data-topic-path={topic ?? row.targetTopic}
        data-command-path={row.targetTopic}
        title={title}
      >
        {head}
        {!expanded && multi && (
          <span className="wf-pick" title={'Read ' + quantity.toLowerCase() + ' · ' + chosen.label}>
            <span aria-hidden="true">{chosen.label}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 10 8"
              width="9"
              height="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            >
              <path d="m2 2 3 3 3-3" />
            </svg>
            <select
              aria-label={label + ' axis'}
              value={chosen.label}
              onChange={(e) => onAxis(row.id, e.currentTarget.value)}
            >
              {axes.map((a) => (
                <option key={a.label} value={a.label}>
                  {a.label}
                </option>
              ))}
            </select>
          </span>
        )}
        {!expanded && readings && chosen && (
          <span className="wf-reading" data-waterfall-insert="" data-axis-reading={chosen.label}>
            <NumberPair
              variant="insert"
              label={readingLabel}
              title={readingLabel}
              measured={chosen.measured[index] ?? null}
              target={chosen.target?.[index] ?? null}
              precision={row.precision ?? 2}
            />
          </span>
        )}
      </div>
      {expanded ? (
        scale
      ) : (
        <div
          className="wf-plot"
          data-waterfall-track=""
          data-y-min={lo}
          data-y-max={hi}
          data-axis-count={axes.length}
        >
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" fill="none">
            {lines.map(({ value, goal }, i) => (
              <g
                key={axes[i].label}
                data-axis={axes[i].label}
                style={axisColor(i + 1)}
                opacity={shown === i ? 1 : 0.54}
              >
                <path
                  vectorEffect="non-scaling-stroke"
                  stroke={shown === i ? 'var(--wf-c0)' : 'var(--wf-axis)'}
                  strokeWidth={shown === i ? 1.5 : 1.1}
                  d={value}
                />
                {goal && (
                  <path
                    vectorEffect="non-scaling-stroke"
                    data-target=""
                    stroke={shown === i ? 'var(--wf-target)' : 'var(--wf-axis)'}
                    strokeWidth={shown === i ? 1.35 : 1}
                    opacity={shown === i ? 1 : 0.55}
                    strokeDasharray="3 3"
                    d={goal}
                  />
                )}
              </g>
            ))}
          </svg>
          {index !== -1 &&
            axes.map((axis, i) => {
              const v = axis.measured[index]
              if (!Number.isFinite(v) || shown !== i) return null
              return (
                <i
                  key={axis.label}
                  className="wf-point"
                  style={{
                    ...axisColor(0),
                    left: ((time[index] - from) * 100) / (to - from) + '%',
                    top: ordinate(v, range) + '%',
                  }}
                />
              )
            })}
        </div>
      )}
    </div>
  )
})
