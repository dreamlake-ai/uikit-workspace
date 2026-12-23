import { memo, useMemo, type CSSProperties } from 'react'
import { NumberPair } from '../NumberPair'
import { nearestSample, ordinate, signalBounds, signalPath, type WaterfallSignal } from './signals'

type StripProps = {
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
  at,
  from,
  to,
  readings,
  selection,
  onAxis,
}: StripProps) {
  const { axes, time, part, quantity, unit, topic, targetTopic } = row
  const multi = axes.length > 1
  const shown = Math.max(
    0,
    axes.findIndex((a) => a.label === (selection ?? row.defaultAxis))
  )
  const chosen = axes[shown] ?? axes[0]
  const { range, lines } = useMemo(() => {
    const range = signalBounds(row)
    const lines = axes.map((a) => ({
      value: signalPath(time, a.measured, [from, to], range),
      goal: a.target ? signalPath(time, a.target, [from, to], range) : null,
    }))
    return { range, lines }
  }, [row, axes, time, from, to])
  const index = nearestSample(time, at)
  const label = [part, quantity].filter(Boolean).join(' · ')
  const detail = [label, unit, topic, targetTopic].filter(Boolean).join('\n')
  const name = row.topicLabel ?? [part, quantity].filter(Boolean).join(' ')
  const compact = row.shortLabel ?? name
  return (
    <div className="wf-strip" data-waterfall-row={row.id} role="group" aria-label={label}>
      <div className="wf-rowhead" data-waterfall-label={topic ?? row.id} title={detail}>
        {row.icon && (
          <span className="wf-icon" aria-hidden="true">
            {row.icon}
          </span>
        )}
        <span className="wf-name">
          <span className="wf-name-long">{name}</span>
          <span className="wf-name-short">{compact}</span>
          {unit && <span className="wf-unit">{unit}</span>}
          {topic && (
            <span className="wf-sr">{[topic, targetTopic].filter(Boolean).join(', ')}</span>
          )}
        </span>
        {multi && (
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
        {readings && chosen && (
          <span className="wf-reading" data-waterfall-insert="" data-axis-reading={chosen.label}>
            <NumberPair
              variant="insert"
              label={[label, chosen.label, unit].filter(Boolean).join(' ')}
              title={[detail, chosen.label, unit].filter(Boolean).join(' ')}
              measured={chosen.measured[index] ?? null}
              target={chosen.target?.[index] ?? null}
              precision={row.precision ?? 2}
            />
          </span>
        )}
      </div>
      <div className="wf-plot" data-waterfall-track="" data-axis-count={axes.length}>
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
                  left: ((at - from) * 100) / (to - from) + '%',
                  top: ordinate(v, range) + '%',
                }}
              />
            )
          })}
      </div>
    </div>
  )
})
