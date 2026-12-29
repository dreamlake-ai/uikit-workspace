import {
  forwardRef,
  useEffect,
  type ButtonHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Slider } from '../Slider'
import { handleStepKey } from './usePlayhead'
import { PhaseTrack, type TransportSegment, type TimelineBlockProps } from './TransportSegments'
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip'
import { PauseSharp, PlaySharp, SkipBackSharp, SkipForwardSharp } from '../VideoAnnotator/icons'

export { PauseSharp, PlaySharp, SkipBackSharp, SkipForwardSharp }

/**
 * One transport button, styled like the VideoAnnotator's control bar: a quiet
 * 30px square (36px for the main play/pause), 6px radius, resting at 75% ink
 * that turns full ink over a 5% ink wash on hover. The label is the tooltip
 * (kit Tooltip, wedge on) and the accessible name, so name the shortcut in it:
 * "Play (Space)".
 */
export interface TransportButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  label: string
  /** The larger centre button (play / pause). */
  primary?: boolean
  /** Use the 24px target shared with compact playback controls. */
  compact?: boolean
  /** Toggle state: accent when on. */
  active?: boolean
  children: ReactNode
}

export const TransportButton = forwardRef<HTMLButtonElement, TransportButtonProps>(
  function TransportButton(
    { label, primary, compact, active, className, children, type = 'button', ...props },
    ref
  ) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            ref={ref}
            type={type}
            aria-label={label}
            data-transport-button=""
            data-compact={compact || undefined}
            className={cn(
              'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] border-0 bg-transparent p-0 outline-none',
              'text-uikit-ink opacity-75 transition-[opacity,background-color,color] duration-[120ms] ease-out',
              'hover:bg-uikit-ink-5 hover:opacity-100',
              'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-uikit-ink focus-visible:-outline-offset-2 focus-visible:opacity-100',
              'disabled:pointer-events-none disabled:opacity-35',
              '[&_svg]:shrink-0 [&_svg]:[stroke-linejoin:miter] [&_svg]:[stroke-linecap:square]',
              compact ? 'h-[24px] w-[24px]' : primary ? 'h-9 w-9' : 'h-[30px] w-[30px]',
              active && 'text-uikit-accent opacity-100',
              className
            )}
            {...props}
          >
            {children}
          </button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    )
  }
)

export type TransportAction = 'start' | 'back' | 'play' | 'pause' | 'stop' | 'forward' | 'end'

export interface TransportTimeline {
  /** Times and step are in seconds. Omit onSeek for read-only timestamps. */
  currentTime: number
  duration: number
  onSeek?: (time: number) => void
  step?: number
  formatTime?: (time: number) => string
  seekLabel?: string
  blockPalette?: TimelineBlockProps['blockPalette']
  renderSegment?: TimelineBlockProps['renderSegment']
  /** Named intervals below the ruler. By default selecting one seeks to its start. */
  segments?: readonly TransportSegment[]
  /** Pass null for no active action. Omit to track the current time. */
  activeSegmentId?: string | null
  /** Handle a segment as an action instead of seeking. */
  onSegmentSelect?: (segment: TransportSegment) => void
}

function clock(seconds: number) {
  const pad = (v: number) => String(Math.floor(v)).padStart(2, '0')
  const h = Math.floor(seconds / 3600)
  return (h ? h + ':' : '') + pad((seconds / 60) % 60) + ':' + pad(seconds % 60)
}

function Timeline({
  timeline,
  onStep,
  disabled,
  playing,
  onTogglePlay,
}: Pick<MediaTransportProps, 'disabled' | 'playing' | 'onTogglePlay' | 'onStep'> & {
  timeline: TransportTimeline
}) {
  const {
    currentTime,
    duration,
    onSeek,
    formatTime = clock,
    step = 0.1,
    seekLabel = 'Seek',
  } = timeline
  const end = Number.isFinite(duration) ? Math.max(0, duration) : 0
  const value = Number.isFinite(currentTime) ? Math.max(0, Math.min(end, currentTime)) : 0
  const slider = onSeek ? (
    <Slider
      className="h-7 min-w-16 flex-1"
      value={[value]}
      max={end}
      step={step > 0 && Number.isFinite(step) ? step : 0.1}
      disabled={disabled || end === 0}
      onKeyDownCapture={(e) => {
        if (!disabled && end > 0) handleStepKey(e, onStep)
      }}
      thumbLabel={seekLabel}
      getValueText={formatTime}
      onValueChange={([s]) => onSeek(Math.min(s, end))}
    />
  ) : null
  return (
    <div
      data-transport-timeline=""
      data-segmented={timeline.segments?.length && end > 0 ? '' : undefined}
      className="flex min-w-fit grow items-center gap-3 whitespace-nowrap px-2 font-uikit-mono text-xs tabular-nums"
    >
      <span data-transport-time="current">{formatTime(value)}</span>
      {timeline.segments?.length && end > 0 ? (
        <PhaseTrack
          onStep={onStep}
          onSeek={onSeek}
          onTogglePlay={onTogglePlay}
          playing={playing}
          formatTime={formatTime}
          seekLabel={seekLabel}
          step={step > 0 && Number.isFinite(step) ? step : 0.1}
          segments={timeline.segments}
          blockPalette={timeline.blockPalette}
          renderSegment={timeline.renderSegment}
          activeId={timeline.activeSegmentId}
          currentTime={value}
          duration={end}
          disabled={disabled}
          onSelect={timeline.onSegmentSelect ?? (onSeek ? (s) => onSeek(s.start) : undefined)}
        />
      ) : (
        (slider ?? <span aria-hidden="true">/</span>)
      )}
      <span data-transport-time="duration" className="text-uikit-muted">
        {formatTime(end)}
      </span>
    </div>
  )
}

export interface MediaTransportProps {
  /** Optional elapsed and total time with a controlled seek bar. */
  timeline?: TransportTimeline
  /** Replace any glyph without losing its tooltip, label or keyboard behavior. */
  icons?: Partial<Record<TransportAction, ReactNode>>
  /** Style all buttons, or target an action via its data-transport-action. */
  buttonClassName?: string
  playing: boolean
  onTogglePlay: () => void
  /** Stop playback and reset the source. Omit for players with no stop action. */
  onStop?: () => void
  stopLabel?: string
  /** Step back / forward (a frame, a second, a version…). Omit to hide. */
  onStep?: (direction: -1 | 1) => void
  /** Jump to the start / end. Omit to hide. */
  onSkip?: (to: 'start' | 'end') => void
  /** Words for the step buttons' tooltips, e.g. "frame" or "5 s". */
  stepLabel?: string
  /** Name for play/pause, e.g. "Play reading". Defaults to Play / Pause. */
  playLabel?: string
  pauseLabel?: string
  disabled?: boolean
  /** 24px controls with smaller icons for dense toolbars. */
  compact?: boolean
  className?: string
}

/**
 * The shared playback cluster: ⏮ ‹ ▶ › ⏭, the same sharp glyphs and quiet
 * buttons as the VideoAnnotator's control bar, so every player in the app
 * looks and behaves alike. Pair with `useMediaKeys` for Space / ← → / Home End.
 */
export function MediaTransport({
  playing,
  onTogglePlay,
  onStop,
  stopLabel = 'Stop',
  onStep,
  onSkip,
  stepLabel = 'frame',
  playLabel = 'Play',
  pauseLabel = 'Pause',
  disabled,
  compact,
  timeline,
  icons,
  buttonClassName,
  className,
}: MediaTransportProps) {
  return (
    <div
      role="group"
      aria-label="Playback"
      className={cn(
        'inline-flex items-center',
        compact ? 'gap-0' : 'gap-1',
        timeline && 'flex-wrap justify-center',
        (timeline?.onSeek || !!timeline?.segments?.length) && 'w-full',
        className
      )}
      data-media-transport=""
      data-compact={compact || undefined}
      data-segmented={timeline?.segments?.length && timeline.duration > 0 ? '' : undefined}
    >
      {onSkip && (
        <TransportButton
          compact={compact}
          data-transport-action="start"
          className={buttonClassName}
          label="Go to start (Home)"
          onClick={() => onSkip('start')}
          disabled={disabled}
        >
          {icons?.start ?? <SkipBackSharp size={compact ? 13 : 15} />}
        </TransportButton>
      )}
      {onStep && (
        <TransportButton
          compact={compact}
          data-transport-action="back"
          className={buttonClassName}
          label={`Back one ${stepLabel} (←)`}
          onClick={() => onStep(-1)}
          disabled={disabled}
        >
          {icons?.back ?? <ChevronLeft size={compact ? 13 : 16} strokeWidth={2} />}
        </TransportButton>
      )}
      <TransportButton
        primary
        compact={compact}
        data-transport-action={playing ? 'pause' : 'play'}
        className={buttonClassName}
        label={`${playing ? pauseLabel : playLabel} (Space)`}
        aria-pressed={playing}
        onClick={onTogglePlay}
        disabled={disabled}
      >
        {playing
          ? (icons?.pause ?? <PauseSharp size={compact ? 12 : 16} />)
          : (icons?.play ?? <PlaySharp size={compact ? 12 : 16} />)}
      </TransportButton>
      {onStop && (
        <TransportButton
          compact={compact}
          data-transport-action="stop"
          className={buttonClassName}
          label={stopLabel}
          onClick={onStop}
          disabled={disabled}
        >
          {icons?.stop ?? (
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              width={compact ? 12 : 16}
              height={compact ? 12 : 16}
            >
              <rect x="2" y="2" width="12" height="12" fill="currentColor" />
            </svg>
          )}
        </TransportButton>
      )}
      {onStep && (
        <TransportButton
          compact={compact}
          data-transport-action="forward"
          className={buttonClassName}
          label={`Forward one ${stepLabel} (→)`}
          onClick={() => onStep(1)}
          disabled={disabled}
        >
          {icons?.forward ?? <ChevronRight size={compact ? 13 : 16} strokeWidth={2} />}
        </TransportButton>
      )}
      {onSkip && (
        <TransportButton
          compact={compact}
          data-transport-action="end"
          className={buttonClassName}
          label="Go to end (End)"
          onClick={() => onSkip('end')}
          disabled={disabled}
        >
          {icons?.end ?? <SkipForwardSharp size={compact ? 13 : 15} />}
        </TransportButton>
      )}
      {timeline && (
        <Timeline
          onStep={onStep}
          timeline={timeline}
          disabled={disabled}
          playing={playing}
          onTogglePlay={onTogglePlay}
        />
      )}
    </div>
  )
}

export interface MediaKeyHandlers {
  onTogglePlay?: () => void
  onStep?: (direction: -1 | 1) => void
  onSkip?: (to: 'start' | 'end') => void
}

function ownsShortcut(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable ||
    el.getAttribute?.('role') === 'slider' ||
    el.getAttribute?.('role') === 'separator'
  )
}

/**
 * Space / ← → / Home End for one player, only while focus is inside `ref`'s
 * element (so two players on a page never both react, and typing elsewhere is
 * never hijacked). Buttons inside keep their own Space; sliders and resize handles keep their navigation keys.
 */
export function useMediaKeys(
  ref: RefObject<HTMLElement | null>,
  { onTogglePlay, onStep, onSkip }: MediaKeyHandlers
) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      if (ownsShortcut(e.target)) return
      const onButton = (e.target as HTMLElement | null)?.closest?.('button')
      if (e.key === ' ' && onTogglePlay && !onButton) {
        e.preventDefault()
        onTogglePlay()
      } else if (e.key === 'ArrowLeft' && onStep) {
        e.preventDefault()
        onStep(-1)
      } else if (e.key === 'ArrowRight' && onStep) {
        e.preventDefault()
        onStep(1)
      } else if (e.key === 'Home' && onSkip) {
        e.preventDefault()
        onSkip('start')
      } else if (e.key === 'End' && onSkip) {
        e.preventDefault()
        onSkip('end')
      }
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  }, [ref, onTogglePlay, onStep, onSkip])
}
