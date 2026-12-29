import { TimelineRange } from '../Waterfall/useTimelineWheel'
import { useContext, useMemo, type CSSProperties, type ReactNode } from 'react'
import { clampTime, pct, type PlaybackStep } from './usePlayhead'
import { WaterfallPanel, type WaterfallTimeProps } from '../Waterfall/WaterfallPanel'
import { cn } from '../../lib/utils'

export type TransportSegment = {
  id: string
  label: string
  /** Short visual label for a narrow segment. The accessible name stays the same. */
  shortLabel?: string
  /** Start and end use the same units as the seek bar. */
  start: number
  /** Defaults to the next segment's start or the end of the timeline. */
  end?: number
  title?: string
  disabled?: boolean
}

export interface TimelineBlockProps {
  blockPalette?: 'brand' | 'outline' | 'iris' | 'ember'
  /** Render non-interactive label content. Return null for the built-in label. */
  renderSegment?: (segment: TransportSegment, state: { index: number; active: boolean; progress: number }) => ReactNode
}

export type TransportSegmentsProps = TimelineBlockProps & {
  segments: readonly TransportSegment[]
  currentTime: number
  duration: number
  /** Beginning of a nonzero frame or time range. */
  origin?: number
  /** Pass null to clear the step, or omit to follow currentTime. */
  activeId?: string | null
  disabled?: boolean
  onSelect?: (segment: TransportSegment) => void
  className?: string
  'aria-label'?: string
}

/** A single row of named intervals. Percentages use the full duration, preserving gaps. */
export function TransportSegments({
  segments,
  blockPalette = 'brand',
  renderSegment,
  currentTime,
  duration,
  origin = 0,
  activeId,
  disabled,
  onSelect,
  className,
  'aria-label': label = 'Timeline segments',
}: TransportSegmentsProps) {
  const limit = origin + duration
  const range = useContext(TimelineRange)
  const steps = useMemo(() => segments
    .filter(s => Number.isFinite(s.start) && s.start >= origin &&
      (s.end === undefined || (Number.isFinite(s.end) && s.end > s.start)))
    .sort((a,b) => a.start - b.start), [segments, origin])
  if (!Number.isFinite(limit) || duration <= 0 || limit <= origin) return null
  const time = Number.isFinite(currentTime)
    ? Math.min(limit, Math.max(origin, currentTime))
    : origin
  // Retain the predecessor crossing the left edge and use the original
  // successor for implicit ends, even when it lies outside the viewport.
  const bound = (fraction: number) => {
    const t = origin + duration * fraction
    let lo = 0, hi = steps.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (steps[mid].start < t) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  const first = Math.max(0, bound(range.start) - 1)
  const last = bound(range.end)
  if (!last) return null

  return (
    <div
      className={cn('seg', className)}
      role="group"
      aria-label={label}
      data-transport-segments=""
      data-block-palette={blockPalette}
    >
      {steps.slice(first, last).map((s, index) => {
        const i = first + index
        const end = Math.min(s.end ?? limit, steps[i + 1]?.start ?? limit)
        if (end <= s.start || end <= origin + range.start * duration) return null
        const width = end - s.start
        const progress = Math.min(1, Math.max(0, (time - s.start) / width))
        const reached = time >= s.start && (time < end || (time === end && end === limit))
        const active = activeId === undefined ? reached : activeId === s.id
        const custom = renderSegment?.(s, { index: i, active, progress })
        const Component = onSelect ? 'button' : 'span'
        return (
          <Component
            key={s.id}
            {...(onSelect
              ? {
                  type: 'button' as const,
                  disabled: disabled || s.disabled,
                  onClick: () => onSelect(s),
                  'aria-label': s.label,
                }
              : {})}
            data-transport-segment={s.id}
            data-action={s.id}
            data-block-slot={i % 4}
            data-reached={reached}
            aria-current={active ? 'step' : undefined}
            title={s.title ?? s.label}
            style={
              {
                left: ((s.start - origin) / duration) * 100 + '%',
                width: (width / duration) * 100 + '%',
                '--segment-progress': progress,
              } as CSSProperties
            }
          >
            <span className="seg-long">{custom ?? s.label}</span>
            {s.shortLabel && (
              <span className="seg-short" aria-hidden="true">
                {s.shortLabel}
              </span>
            )}
          </Component>
        )
      })}
    </div>
  )
}

type PhaseTrackProps = TransportSegmentsProps & Pick<WaterfallTimeProps, 'userActions' | 'actionPlugins'> & {
  timelinePadding?: CSSProperties['paddingInlineEnd']
  onSeek?: (time: number) => void
  onTogglePlay?: () => void
  onStep?: PlaybackStep
  formatTime: (time: number) => string
  seekLabel: string
  step: number
  playing?: boolean
  unit?: string
}

/** Use a single playhead for every phase. The band selects a phase and the
 * ruler above it seeks to an exact frame or time. */
export function PhaseTrack({
  onSeek,
  onTogglePlay,
  onStep,
  seekLabel,
  formatTime,
  step,
  playing,
  unit,
  timelinePadding,
  userActions,
  actionPlugins,
  ...segments
}: PhaseTrackProps) {
  const origin = segments.origin ?? 0
  const { currentTime, duration, disabled } = segments
  if (!onSeek) {
    const at = clampTime(currentTime - origin, duration)
    return (
      <div data-transport-rail="">
        <TransportSegments {...segments} />
        <i
          aria-hidden="true"
          data-transport-cursor=""
          style={{ left: `clamp(0px, ${pct(at, duration)} - 1px, 100% - 2px)` }}
        />
      </div>
    )
  }
  return (
    <div data-transport-rail="">
      <WaterfallPanel
        view="timeline"
        origin={origin}
        userActions={userActions}
        header={userActions ? <div className="wf-head"><span className="wf-prefix">Time</span></div> : undefined}
        actionPlugins={actionPlugins}
        unit={unit}
        timelinePadding={timelinePadding}
        currentTime={currentTime}
        duration={duration}
        step={step}
        playing={playing}
        formatTime={formatTime}
        seekLabel={seekLabel}
        disabled={disabled}
        continuous={false}
        seekWhileDragging
        onTogglePlay={onTogglePlay}
        onStep={onStep}
        onSeek={onSeek}
      >
        {(at) => (
          <div className="wf-phases">
            <div className="wf-lane">
              <TransportSegments {...segments} currentTime={at} />
            </div>
          </div>
        )}
      </WaterfallPanel>
    </div>
  )
}
