import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { Slider } from '../Slider'
import { handleStepKey, type PlaybackStep } from './usePlayhead'

export interface TimelineMarkersProps {
  /** Event times in seconds, on the same clock as the visible window. */
  times: readonly number[]
  start: number
  end: number
}

/** Already ordered recordings can be searched in place. Never mutate caller data. */
export function orderedEventTimes(times: readonly number[]): readonly number[] {
  for (let i = 0; i < times.length; i++) {
    if (!Number.isFinite(times[i]) || times[i] < times[i - 1]) {
      return times.filter(Number.isFinite).sort((a, b) => a - b)
    }
  }
  return times
}

/** Insertion point in a sorted stream. Skip dense runs without iterating every sample. */
export function eventIndex(times: readonly number[], time: number, after = false, lo = 0) {
  let hi = times.length
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    if (times[mid] < time || (after && times[mid] === time)) lo = mid + 1
    else hi = mid
  }
  return lo
}

function markerTimes(times: readonly number[], start: number, end: number, width: number) {
  const result: number[] = []
  const secondsPerPixel = (end - start) / width
  if (!Number.isFinite(secondsPerPixel) || secondsPerPixel <= 0) return result

  // Keep an actual timestamp in each 14px bucket. Two samples on opposite
  // sides of a bucket edge can still be closer than a diamond's footprint.
  const gap = 12 * secondsPerPixel
  let i = eventIndex(times, start)
  while (i < times.length && times[i] <= end) {
    const time = times[i]
    result.push(time)
    const bucket = Math.floor((time - start) / secondsPerPixel / 14)
    const next = Math.max(start + (bucket + 1) * 14 * secondsPerPixel, time + gap)
    i = eventIndex(times, next, next === time, i + 1)
  }

  // Give an event at the end of the clip priority over the last partial bucket.
  if (result.length && times[eventIndex(times, end)] === end && result.at(-1) !== end) {
    if (end - result.at(-1)! >= gap) result.push(end)
    else if (result.length > 1 || result[0] !== start) result[result.length - 1] = end
  }
  return result
}

/** Decorative overlay for a positioned rail. More samples appear as the window narrows. */
export const TimelineMarkers = memo(function TimelineMarkers({
  times,
  start,
  end,
}: TimelineMarkersProps) {
  const rail = useRef<HTMLDivElement>(null)
  // A server-rendered rail has no known width yet. Wait for measurement so
  // the first mobile paint never shows a desktop-sized cluster of diamonds.
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = rail.current
    if (!el) return
    const update = (w: number) => {
      if (w > 0) setWidth(w)
    }
    update(el.getBoundingClientRect().width || 1024)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const sorted = useMemo(() => orderedEventTimes(times), [times])
  const visible = useMemo(() => markerTimes(sorted, start, end, width), [sorted, start, end, width])

  return (
    <div
      ref={rail}
      aria-hidden="true"
      data-slot="timeline-markers"
      className="pointer-events-none absolute inset-0"
    >
      {visible.map((time) => (
        <span
          key={time}
          data-slot="timeline-event"
          data-time={time}
          style={{ left: ((time - start) / (end - start)) * 100 + '%' }}
        />
      ))}
    </div>
  )
})

export interface MediaScrubberProps {
  /** The current time and clip length in seconds. */
  value: number
  duration: number
  onSeek: (time: number) => void
  /** One notification per completed pointer gesture or keyboard change. */
  onSeekCommit?: (time: number, from: number) => void
  /** Let the source choose a sample for Left and Right. */
  onStep?: PlaybackStep
  /** Time increment for seeking in seconds. Defaults to a frame at 60 fps. */
  step?: number
  /** Drag between samples without changing keyboard step size. */
  continuous?: boolean
  /** Instant events annotate the track without constraining the seek position. */
  events?: readonly number[]
  disabled?: boolean
  label?: string
  className?: string
}

/** A controlled seek bar for a transport that already shows its own timestamps. */
export function MediaScrubber({
  value,
  duration,
  onSeek,
  onSeekCommit,
  onStep,
  step = 1 / 60,
  continuous = false,
  events,
  disabled,
  label = 'Playback time',
  className,
}: MediaScrubberProps) {
  const end = Number.isFinite(duration) && duration > 0 ? duration : 0
  const current = Number.isFinite(value) ? Math.min(end, Math.max(0, value)) : 0
  const gesture = useRef<{ id: number; from: number; to?: number } | null>(null)
  const cancel = (e: React.PointerEvent) => {
    if (gesture.current?.id === e.pointerId) gesture.current = null
  }
  return (
    <div data-slot="media-scrubber" className={cn('relative min-w-0 flex-1', className)}
      onPointerDownCapture={(e) => {
        if (onSeekCommit && !disabled && e.button === 0 && !gesture.current)
          gesture.current = { id: e.pointerId, from: current }
      }}
      onPointerUp={(e) => {
        const drag = gesture.current
        if (!drag || drag.id !== e.pointerId) return
        gesture.current = null
        if (!disabled && drag.to != null) onSeekCommit?.(drag.to, drag.from)
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
    >
      <Slider
        value={[current]}
        continuous={continuous}
        min={0}
        max={end}
        step={step > 0 && Number.isFinite(step) ? step : 1 / 60}
        disabled={disabled || end === 0}
        onKeyDownCapture={(e) => {
          if (!disabled && end > 0) handleStepKey(e, onStep)
        }}
        thumbLabel={label}
        getValueText={(time) => time.toFixed(3) + ' s'}
        onValueChange={([time]) => {
          if (gesture.current) gesture.current.to = time
          else onSeekCommit?.(time, current)
          onSeek(time)
        }}
        className="h-7"
      />
      {!!events?.length && <TimelineMarkers times={events} start={0} end={end} />}
    </div>
  )
}
