import type { CSSProperties, ReactNode, Ref } from 'react'
import { clampTime, pct, usePlayhead, type PlaybackStep } from '../MediaTransport/usePlayhead'
import { CursorOverlay } from './CursorOverlay'
import { Tick } from './Tick'
import { layoutRuler, minorTicks } from './rulerLayout'

/** A view reads the host clock. It never starts a timer or rounds animation time. */
export interface WaterfallTimeProps {
  currentTime: number
  duration: number
  onSeek: (time: number) => void
  /** Seconds per keyboard step. Left and Right defer to onStep when supplied. */
  step?: number
  onStep?: PlaybackStep
  /** Forward sub-frame pointer positions. Defaults to true. */
  continuous?: boolean
  /** Send seeks during a drag. Defaults to one commit on release for expensive simulations. */
  seekWhileDragging?: boolean
  disabled?: boolean
  playing?: boolean
  onTogglePlay?: () => void
  seekLabel?: string
  formatTime?: (time: number) => string
  formatTick?: (time: number) => string
}

export const stamp = (t: number) => t.toFixed(3) + 's'
export const safeDuration = (t: number) => (Number.isFinite(t) && t > 0 ? t : 0)
export const safeStep = (t?: number) => (t && Number.isFinite(t) && t > 0 ? t : 0.01)

type PanelProps = WaterfallTimeProps & {
  windowRef?: Ref<HTMLDivElement>
  header?: ReactNode
  children: (at: number) => ReactNode
  empty?: boolean
  view: 'curves' | 'timeline'
  className?: string
  'aria-label'?: string
  tall?: boolean
  readings?: boolean
}

/** The ruler, playhead and rows use the same plot bounds and unrounded preview. */
export function WaterfallPanel({
  windowRef,
  header,
  children,
  empty,
  view,
  className,
  'aria-label': label,
  tall,
  readings,
  currentTime,
  duration,
  step,
  playing,
  disabled,
  formatTime = stamp,
  formatTick,
  seekLabel = 'Seek',
  onSeek,
  onStep,
  onTogglePlay,
  continuous = true,
  seekWhileDragging = false,
}: PanelProps) {
  const length = safeDuration(duration)
  const interval = safeStep(step)
  const timeToPercent = (t: number) => (100 * t) / (length || 1)
  const { surface, at, ticks, ruler } = usePlayhead({
    length,
    time: clampTime(currentTime, length),
    step: interval,
    playing,
    disabled: disabled || !length,
    continuous,
    live: seekWhileDragging,
    onSeek,
    onStep,
    onTogglePlay,
    formatTime,
    formatTick,
    label: seekLabel,
    view,
    renderScale({ at, ticks, width, mark }) {
      const label = formatTime(at)
      const marks = ticks.map((time) => ({ time, label: mark(time) }))
      const scale = layoutRuler(marks, width, timeToPercent, {
        time: at,
        label,
      })
      const cursor = width * timeToPercent(at) / 100
      const half = Math.min(width, scale.badgeWidth) / 2
      const center = Math.max(half, Math.min(width - half, cursor))
      // Lean the wedge toward the cursor as the badge stops at either edge.
      const base = Math.max(6, Math.min(width - 6, cursor))
      return (
        <>
          {Number.isFinite(width) && width >= 12 && Math.abs(cursor - center) > 0.01 && (
            <i
              aria-hidden="true"
              data-slot="waterfall-wedge"
              style={{
                left: base - 6,
                width: 12,
                clipPath: `polygon(0 0, 100% 0, ${cursor - base + 6}px 100%)`,
              }}
            />
          )}
          {minorTicks(ticks, width, length, interval).map((t) => (
            <i key={t} data-slot="waterfall-minor-tick" style={{ left: pct(t, length) }} />
          ))}
          {scale.ticks.map(({ time, label }) => (
            <Tick key={time} time={time} label={label} timeToPercent={timeToPercent} />
          ))}
          <CursorOverlay
            aria-hidden="true"
            data-slot="waterfall-playhead"
            left={timeToPercent(at)}
            style={{ left: 'min(' + pct(at, length) + ', 100% - 1px)' }}
            label={label}
            readoutWidth={scale.badgeWidth}
            color="var(--wf-playhead)"
            showReadout
            currentTimeLabel
          />
        </>
      )
    },
  })
  return (
    <div
      role="group"
      aria-label={label ?? (view === 'curves' ? 'Signal curves' : 'Phase timeline')}
      data-waterfall-panel=""
      data-view={view}
      data-tall={tall}
      data-labels={!!header}
      data-readings={readings}
      className={'wf-player wf-panel ' + (className ?? '')}
    >
      <div className="wf-window" ref={windowRef}>
        <div
          className="wf-surface"
          style={{ '--wf-position': pct(at, length) } as CSSProperties}
          {...surface}
        >
          <div className="wf-heading" data-waterfall-header="">
            {header}
            {ruler}
          </div>
          {children(at)}
          {length > 0 && !empty && (
            <div className="wf-gridlines" aria-hidden="true">
              {ticks.slice(1, -1).map((t) => (
                <i key={t} style={{ left: pct(t, length) }} />
              ))}
              <i className="wf-cursor" data-waterfall-cursor="" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
