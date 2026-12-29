import { ZoomControl } from '../Toolbar/ZoomControl'
import { TimelineRange, useTimelineWheel } from './useTimelineWheel'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { clampTime, pct, usePlayhead, type PlaybackStep } from '../MediaTransport/usePlayhead'
import { UserActionRow, type UserActions, type UserActionPlugins } from './UserActions'
import { CursorOverlay } from './CursorOverlay'
import { Tick } from './Tick'
import { layoutRuler, minorTicks } from './rulerLayout'

/** A view reads the host clock. It never starts a timer or rounds animation time. */
export interface WaterfallTimeProps {
  /** Optional source-time history shared by the transport, timeline and curves. */
  userActions?: UserActions
  actionPlugins?: UserActionPlugins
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
  /** Phase tracks can start at a source frame other than zero. */
  origin?: number
  /** Space after the timeline ruler and all lanes. Does not extend the clock. */
  timelinePadding?: CSSProperties['paddingInlineEnd']
  unit?: string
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
  timelinePadding,
  origin = 0,
  unit,
  header,
  children,
  empty,
  view,
  className,
  'aria-label': label,
  tall,
  readings,
  currentTime,
  userActions,
  actionPlugins,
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
  const { ref: panelRef, range, zoom, onZoom } = useTimelineWheel(
    view === 'timeline', unit && unit !== 's' ? 0 : length, clampTime(currentTime - origin, length) / (length || 1)
  )
  const visible = (t: number) => t >= range.start * length && t <= range.end * length
  const interval = safeStep(step)
  const timeToPercent = (t: number) => (100 * t) / (length || 1)
  const { surface, at, ticks, ruler } = usePlayhead({
    length,
    origin,
    unit,
    time: origin + clampTime(currentTime - origin, length),
    step: interval,
    playing,
    disabled: disabled || !length,
    continuous,
    live: seekWhileDragging,
    onSeek,
    onSeekCommit: userActions && ((to, from) => userActions.record(to, 'Seek', 'From ' + formatTime(from))),
    onStep,
    onTogglePlay,
    formatTime,
    formatTick,
    label: seekLabel,
    view,
    renderScale({ at, ticks, width, mark }) {
      const label = formatTime(at)
      // Labels use source time. Pixel locations are relative to the first frame.
      const offsetTime = at - origin
      const marks = ticks.filter(visible).map((time) => ({ time, label: mark(origin + time) }))
      const scale = layoutRuler(marks, width, timeToPercent, {
        time: offsetTime,
        label,
        inset: 6,
      })
      const cursor = width * timeToPercent(offsetTime) / 100
      const half = Math.min(width, scale.badgeWidth) / 2 + scale.inset
      const center = Math.max(half, Math.min(width - half, cursor))
      const offset = cursor - center
      return (
        <>
          {minorTicks(ticks, width, length, interval).filter(visible).map((t) => (
            <i key={t} data-slot="waterfall-minor-tick" style={{ left: pct(t, length) }} />
          ))}
          {scale.ticks.map(({ time, label }) => (
            <Tick key={time} time={time} label={label} timeToPercent={timeToPercent} />
          ))}
          <CursorOverlay
            aria-hidden="true"
            data-slot="waterfall-playhead"
            left={timeToPercent(offsetTime)}
            style={{ left: 'var(--wf-playhead-x)' }}
            label={label}
            readoutWidth={scale.badgeWidth}
            readoutOffset={Number.isFinite(width) && width >= 12 ? offset : 0}
            readoutInset={scale.inset}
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
      ref={panelRef}
      role="group"
      aria-label={label ?? (view === 'curves' ? 'Signal curves' : 'Phase timeline')}
      data-waterfall-panel=""
      data-view={view}
      data-tall={tall}
      data-labels={!!header}
      data-readings={readings}
      className={'wf-player wf-panel ' + (className ?? '')}
    >
      <div
        className="wf-window"
        ref={windowRef}
        style={view === 'timeline' ? { paddingInlineEnd: timelinePadding } : undefined}
      >
        <div
          className="wf-surface"
          style={{ '--wf-position': pct(at - origin, length) } as CSSProperties}
          {...surface}
        >
          <div className="wf-heading" data-waterfall-header="">
            {header}
            {ruler}
          </div>
          <TimelineRange.Provider value={range}>
            {userActions && (
              <UserActionRow actions={userActions} origin={origin} actionPlugins={actionPlugins} duration={length} disabled={disabled || !length}
                seek={onSeek} formatTime={formatTime} />
            )}
            {children(at)}
          </TimelineRange.Provider>
          {length > 0 && !empty && (
            <div className="wf-gridlines" aria-hidden="true">
              {ticks.slice(1, -1).filter(visible).map((t) => (
                <i key={t} style={{ left: pct(t, length) }} />
              ))}
              <i className="wf-cursor" data-waterfall-cursor="" />
            </div>
          )}
        </div>
      </div>
      {view === 'timeline' && length > 0 && (
        <ZoomControl className="wf-zoom" buttons="chevrons" zoom={zoom} minZoom={1} maxZoom={64} onZoom={onZoom} />
      )}
    </div>
  )
}
