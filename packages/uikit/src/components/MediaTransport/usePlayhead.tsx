import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { adjacentStep } from '../../lib/adjacentStep'

export const clampTime = (time: number, duration: number) =>
  Number.isFinite(time) ? Math.min(Math.max(0, time), duration) : 0

export function alignedTime(time: number, duration: number, step: number) {
  if (time >= duration) return duration
  return clampTime(Number((Math.round(time / step) * step).toPrecision(12)), duration)
}

export const pct = (time: number, length: number) => (100 * time) / (length || 1) + '%'

/** Evenly spaced major ticks with space reserved for both endpoints. */
export function rulerTicks(
  length: number,
  width: number,
  minimum = 0,
  labelCharacters = 0,
  snapToStep = false
) {
  if (length <= 0 || !Number.isFinite(length) || !Number.isFinite(width)) return [0]
  // Endpoint labels are edge-aligned. Account for long frame and time codes.
  const labelWidth = Math.max(18, Math.ceil(labelCharacters * 6.4))
  const separation = Math.max(54, labelWidth + 12)
  if (width < 2 * labelWidth + 6) return [0]
  // Work in whole steps on a frame timeline and in seconds on a continuous ruler.
  const unit = snapToStep && minimum > 0 ? minimum : 1
  const raw = length / unit / Math.max(1, Math.floor((width - labelWidth) / separation))
  const power = 10 ** Math.floor(Math.log10(raw))
  const options = snapToStep && power <= 1 ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]
  const interval = Math.max(minimum, (options.find((n) => n * power >= raw) ?? 10) * power * unit)
  const ticks = [0]
  for (let i = 1; i * interval < length && interval > 0; i++) {
    if (((length - i * interval) * width) / length < Math.max(46, 1.5 * labelWidth + 6)) break
    ticks.push(Number((i * interval).toPrecision(10)))
  }
  ticks.push(length)
  return ticks
}

export type PlaybackStep = (direction: -1 | 1) => void

// The host knows which sample comes next, even for equal or irregular times.
// Up/Down still use the numeric step. Pointer seeks can be continuous.
export function handleStepKey(e: KeyboardEvent, onStep?: PlaybackStep) {
  if (!onStep || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return false
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return false
  e.preventDefault()
  e.stopPropagation()
  onStep(e.key === 'ArrowRight' ? 1 : -1)
  return true
}

type PlayheadProps = {
  length: number
  time: number
  step: number
  origin?: number
  disabled?: boolean
  playing?: boolean
  onSeek: (time: number) => void
  /** One completed user seek, even when live previews update on every move. */
  onSeekCommit?: (time: number, from: number) => void
  onTogglePlay?: () => void
  onStep?: PlaybackStep
  formatTime: (time: number) => string
  label: string
  /** Clear any hover or drag when the visible content changes. */
  view?: string
  unit?: string
  formatTick?: (t: number) => string
  /** Draw the scale within this slider, preserving its pointer and key handling. */
  renderScale?: (scale: {
    at: number
    ticks: number[]
    width: number
    mark: (seconds: number) => string
  }) => import('react').ReactNode
  continuous?: boolean
  live?: boolean
}

/** The slider is the time ruler itself. Pointer drags preview locally, then
 * commit on release. Media players can also seek while dragging. */
export function usePlayhead({
  length,
  time,
  step,
  origin = 0,
  disabled,
  playing,
  onSeek,
  onSeekCommit,
  onTogglePlay,
  onStep,
  formatTime,
  label,
  view,
  unit = 's',
  formatTick,
  renderScale,
  continuous = false,
  live = false,
}: PlayheadProps) {
  const ref = useRef<HTMLDivElement>(null)
  const pointer = useRef<{
    id: number
    x: number
    y: number
    moved: boolean
    from: number
    /** Where the pointer was last, and the time it chose there. */
    at: { x: number; value: number }
    lastCommit?: number
  } | null>(null)
  const [preview, setPreview] = useState<number | null>(null)
  const [width, setWidth] = useState(480)
  const clear = () => {
    pointer.current = null
    setPreview(null)
  }
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const size = () => setWidth(node.clientWidth)
    size()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(size)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(clear, [view, origin, disabled])
  // The length changes while a recording grows or a simulation runs ahead. A
  // hover then points at another time. A drag goes on: it keeps the time it
  // chose, and its next movement reads the new scale.
  useEffect(() => {
    if (!pointer.current) setPreview(null)
  }, [time, playing, length])
  const at = origin + clampTime((disabled ? time : (preview ?? time)) - origin, length)
  const mark = (value: number) => {
    if (formatTick) return formatTick(value)
    if (unit === 's' && length >= 60) return formatTime(value)
    return Number(value.toFixed(4)) + unit
  }
  const characters = Math.max(mark(origin).length, mark(origin + length).length)
  const ticks = useMemo(
    () => rulerTicks(length, width, step, characters, !continuous),
    [length, width, step, characters, continuous]
  )
  const snap = (t: number) => origin + alignedTime(t - origin, length, step)
  const sample = (e: PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect()
    const offset = clampTime(((e.clientX - rect.left) * length) / Math.max(rect.width, 1), length)
    return continuous ? origin + offset : snap(origin + offset)
  }
  /** A pointer that has not moved keeps its time, also on a scale that has changed. */
  const settle = (e: PointerEvent, last: { x: number; value: number }) =>
    e.clientX === last.x ? origin + clampTime(last.value - origin, length) : sample(e)
  const rail = (e: PointerEvent) =>
    (e.target as Element).closest('[data-time-ruler],[data-waterfall-track]')
  const surface = {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (disabled || e.button !== 0 || e.isPrimary === false || !rail(e)) return
      const value = sample(e)
      pointer.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        moved: false,
        from: time,
        at: { x: e.clientX, value },
      }
      e.currentTarget.setPointerCapture(e.pointerId)
      setPreview(value)
      if (live && e.pointerType === 'mouse') {
        pointer.current.lastCommit = value
        onSeek(value)
      }
      ref.current?.focus({ preventScroll: true })
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const drag = pointer.current
      if (disabled) return
      if (drag) {
        if (e.pointerId !== drag.id) return
        const dx = Math.abs(e.clientX - drag.x),
          dy = Math.abs(e.clientY - drag.y)
        if (!drag.moved && dy > 5 && dy > dx) {
          clear()
          return
        }
        if (dx > 4) drag.moved = true
        const value = settle(e, drag.at)
        drag.at = { x: e.clientX, value }
        setPreview(value)
        if (live && drag.moved && drag.lastCommit !== value) {
          drag.lastCommit = value
          onSeek(value)
        }
      } else if (!live && !playing && e.pointerType === 'mouse')
        setPreview(rail(e) ? sample(e) : null)
    },
    onPointerLeave() {
      if (!pointer.current) setPreview(null)
    },
    onPointerUp(e: PointerEvent<HTMLDivElement>) {
      if (pointer.current?.id !== e.pointerId) return
      const drag = pointer.current
      clear()
      if (!disabled && (drag.moved || Math.abs(e.clientY - drag.y) <= 5)) {
        const value = settle(e, drag.at)
        if (drag.lastCommit !== value) onSeek(value)
        onSeekCommit?.(value, drag.from)
      }
    },
    onPointerCancel: clear,
    onLostPointerCapture(e: PointerEvent<HTMLDivElement>) {
      if (pointer.current?.id === e.pointerId) clear()
    },
  }
  const ruler = (
    <div
      ref={ref}
      data-time-ruler=""
      data-waterfall-axis={view ? '' : undefined}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={origin}
      aria-valuemax={origin + length}
      aria-valuenow={time}
      aria-valuetext={formatTime(time)}
      aria-disabled={disabled}
      aria-orientation="horizontal"
      onKeyDown={(e) => {
        if (disabled || e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey) return
        if (handleStepKey(e, onStep)) {
          clear()
          return
        }
        const commit = (value: number) => {
          onSeek(value)
          onSeekCommit?.(value, time)
        }
        switch (e.key) {
          case 'Home':
            commit(origin)
            break
          case 'End':
            commit(origin + length)
            break
          case 'ArrowLeft':
          case 'ArrowDown':
            commit(adjacentStep(time, -1, step, origin, origin + length))
            break
          case 'ArrowRight':
          case 'ArrowUp':
            commit(adjacentStep(time, 1, step, origin, origin + length))
            break
          case 'PageUp':
            commit(snap(time + length * 0.1))
            break
          case 'PageDown':
            commit(snap(time - length * 0.1))
            break
          case ' ':
            if (!onTogglePlay) return
            onTogglePlay()
            break
          default:
            return
        }
        clear()
        e.preventDefault()
      }}
    >
      {renderScale
        ? renderScale({ at, ticks, width, mark })
        : ticks.map((t) => (
            <span key={t} style={{ left: pct(t, length) }}>
              {mark(origin + t)}
            </span>
          ))}
    </div>
  )
  return { surface, ruler, at, ticks, clear }
}
