import { memo, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ChartNoAxesCombined,
  Columns3,
  ChevronDown,
  ChevronRight,
  Columns2,
  UnfoldVertical,
  FoldVertical,
} from 'lucide-react'
import {
  MediaTransport,
  MediaScrubber,
  useMediaKeys,
  type MediaTransportProps,
} from '../MediaTransport'
import { adjacentStep } from '../../lib/adjacentStep'
import { clampTime } from '../MediaTransport/usePlayhead'
import { WaterfallCurves, type WaterfallCurvesProps } from './WaterfallCurves'
import { WaterfallTimeline, type WaterfallTimelineProps } from './WaterfallTimeline'
import { safeDuration, safeStep, stamp, type WaterfallTimeProps } from './WaterfallPanel'

export { WaterfallCurves, type WaterfallCurvesProps } from './WaterfallCurves'
export { WaterfallTimeline, type WaterfallTimelineProps } from './WaterfallTimeline'
export type { WaterfallTimeProps } from './WaterfallPanel'
export {
  sampleSpan,
  type WaterfallAxis,
  type WaterfallGroup,
  type WaterfallSignal,
} from './signals'
export type WaterfallView = 'curves' | 'timeline'
export type WaterfallPlayback = Omit<MediaTransportProps, 'timeline'> &
  WaterfallTimeProps & {
    /** The host applies the rate to elapsed time. Seeking and stepping stay in source seconds. */
    playbackRate?: number
    /** Supply this handler to show the speed selector. */
    onPlaybackRateChange?: (rate: number) => void
    playbackRates?: readonly number[]
  }
export interface WaterfallPlayerProps
  extends
    Partial<Pick<WaterfallCurvesProps, 'signals' | 'groups' | 'searchable' | 'readings'>>,
    Pick<WaterfallTimelineProps, 'phases' | 'lanes' | 'onPhaseSelect' | 'activePhaseId'> {
  playback: WaterfallPlayback
  /** Attach the transport to the panel or leave a gap for a separate control bar. */
  transport?: 'attached' | 'detached'
  /** Height of the open player. Rows scroll inside the plot. Folding releases the space. */
  height?: CSSProperties['height']
  /** Fold the panel independently from switching Curves and Timeline. */
  disclosure?: {
    expanded: boolean
    onExpandedChange: (expanded: boolean) => void
    /** Preserve direct seeking in the folded transport, if the source supports it. */
    scrubber?: boolean
  }
  /** Extra controls before the playback buttons. */
  leading?: ReactNode
  /** The initial view when both phases and signals are present. */
  defaultView?: WaterfallView
  view?: WaterfallView
  onViewChange?: (view: WaterfallView) => void
  defaultReadings?: boolean
  onReadingsChange?: (show: boolean) => void
  /** Use the host's keyboard handling, e.g. in a 3D scene. */
  keyboard?: boolean
  /** Taller plots keep all labels and numbers on one line. */
  defaultTall?: boolean
  /** Extra controls at the end of the playback row. */
  tools?: ReactNode
  className?: string
  'aria-label'?: string
}

const defaultRates = [0.25, 0.5, 1, 1.5, 2]
// Avoid rebuilding the menu on every frame of playback.
const PlaybackSpeed = memo(function PlaybackSpeed({
  rate,
  rates,
  onChange,
  disabled,
}: {
  rate: number
  rates: readonly number[]
  onChange: (rate: number) => void
  disabled: boolean
}) {
  return (
    <label className="wf-rate">
      <select
        aria-label="Playback speed"
        value={rate}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      >
        {Array.from(new Set([...rates, rate]))
          .filter((rate) => Number.isFinite(rate) && rate > 0)
          .sort((a, b) => a - b)
          .map((rate) => (
            <option key={rate} value={rate}>
              {rate}×
            </option>
          ))}
      </select>
      <ChevronDown aria-hidden="true" size={12} />
    </label>
  )
})

const empty: readonly never[] = []
/** Convenience composition. Each panel also works alone under an existing transport. */
export function WaterfallPlayer({
  playback,
  transport = 'detached',
  height,
  signals = empty,
  groups = empty,
  disclosure,
  leading,
  phases = [],
  lanes = [],
  defaultView = 'curves',
  view,
  onViewChange,
  onPhaseSelect,
  activePhaseId,
  readings,
  defaultReadings = true,
  onReadingsChange,
  defaultTall = false,
  keyboard = true,
  searchable = true,
  tools,
  className,
  'aria-label': label = 'Playback waterfall',
}: WaterfallPlayerProps) {
  const {
    currentTime,
    duration,
    onSeek,
    step,
    continuous = true,
    seekWhileDragging,
    formatTime = stamp,
    formatTick,
    seekLabel = 'Seek',
    playbackRate = 1,
    playbackRates = defaultRates,
    onPlaybackRateChange,
    ...controls
  } = playback
  const length = safeDuration(duration)
  const tick = safeStep(step)
  const disabled = controls.disabled || length === 0
  const here = clampTime(currentTime, length)
  const [mode, setMode] = useState(defaultView)
  const [tall, setTall] = useState(defaultTall)
  const [show, setShow] = useState(defaultReadings)
  const panelId = useId()
  const panelOpen = disclosure?.expanded ?? true
  const fixed = panelOpen && height != null
  const shell = useRef<HTMLDivElement>(null)
  const columns = readings ?? show
  const hasTimeline = phases.length > 0 || lanes.length > 0
  const canSwitch = hasTimeline && !!signals.length
  const active = !hasTimeline ? 'curves' : !signals.length ? 'timeline' : (view ?? mode)
  const curves = active === 'curves'
  const clock: WaterfallTimeProps = {
    currentTime: here,
    duration: length,
    step: tick,
    disabled,
    continuous,
    seekWhileDragging,
    formatTime,
    formatTick,
    seekLabel,
    playing: controls.playing,
    onStep: controls.onStep,
    onTogglePlay: controls.onTogglePlay,
    onSeek,
  }
  const selectView = (next: WaterfallView) => {
    if (next === active) return
    setMode(next)
    onViewChange?.(next)
  }
  const seek = (t: number) => {
    if (!disabled) onSeek(clampTime(t, length))
  }
  const nudge = (direction: -1 | 1) => seek(adjacentStep(here, direction, tick, 0, length))
  const skip = (end: 'start' | 'end') => seek(end === 'end' ? length : 0)
  useMediaKeys(
    shell,
    keyboard && !disabled
      ? {
          onTogglePlay: controls.onTogglePlay,
          onStep: controls.onStep ?? nudge,
          onSkip: controls.onSkip ?? skip,
        }
      : {}
  )
  return (
    <div
      ref={shell}
      role="group"
      aria-label={label}
      data-waterfall=""
      data-waterfall-player=""
      data-transport-placement={transport}
      data-fixed-height={fixed || undefined}
      style={fixed ? { height } : undefined}
      data-view={active}
      data-folded={!panelOpen || undefined}
      data-tall={tall}
      data-readings={columns}
      className={'wf-player ' + (className ?? '')}
    >
      <div className="wf-toolbar">
        <div className="wf-view-tools">
          {canSwitch && panelOpen && (
            <div className="wf-switch" role="group" aria-label="Waterfall view">
              {(['curves', 'timeline'] as const).map((v) => {
                const Icon = v === 'curves' ? ChartNoAxesCombined : Columns3
                const name = v === 'curves' ? 'Curves' : 'Timeline'
                return (
                  <button
                    type="button"
                    key={v}
                    aria-pressed={active === v}
                    title={name}
                    aria-label={name}
                    onClick={() => selectView(v)}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{name}</span>
                  </button>
                )
              })}
            </div>
          )}
          {curves && panelOpen && (
            <button
              type="button"
              className="wf-tool"
              aria-label="Taller curves"
              title={tall ? 'Compact curves' : 'Taller curves'}
              aria-pressed={tall}
              onClick={() => setTall(!tall)}
            >
              {tall ? (
                <FoldVertical aria-hidden="true" size={15} />
              ) : (
                <UnfoldVertical aria-hidden="true" size={15} />
              )}
            </button>
          )}
          {curves && panelOpen && (
            <button
              type="button"
              className="wf-tool wf-eye"
              title={columns ? 'Hide readings' : 'Show readings'}
              aria-label="Show readings"
              aria-pressed={columns}
              onClick={() => {
                setShow(!columns)
                onReadingsChange?.(!columns)
              }}
            >
              <Columns2 size={15} aria-hidden="true" />
              <span>Readings</span>
            </button>
          )}
        </div>
        <div className="wf-transport" data-waterfall-transport="">
          {leading}
          <MediaTransport compact {...controls} disabled={disabled} />
        </div>
        <div className="wf-playback-status">
          {onPlaybackRateChange && (
            <PlaybackSpeed
              rate={playbackRate}
              rates={playbackRates}
              onChange={onPlaybackRateChange}
              disabled={disabled}
            />
          )}
          <div className="wf-clock" data-waterfall-time="">
            {/* While expanded, the ruler owns the transport's preview time. */}
            <span data-waterfall-current="" data-transport-time={panelOpen ? undefined : 'current'}>
              {formatTime(here)}
            </span>
            {!panelOpen && (
              <>
                <span aria-hidden="true">/</span>
                <span data-transport-time="duration">{formatTime(length)}</span>
              </>
            )}
          </div>
          {tools}
          {disclosure && (
            <button
              type="button"
              className="wf-tool"
              aria-expanded={panelOpen}
              aria-controls={panelId}
              aria-label={panelOpen ? 'Collapse waterfall' : 'Expand waterfall'}
              onClick={() => disclosure.onExpandedChange(!panelOpen)}
            >
              {panelOpen ? (
                <ChevronDown aria-hidden size={16} />
              ) : (
                <ChevronRight aria-hidden size={16} />
              )}
            </button>
          )}
        </div>
        {!panelOpen && disclosure?.scrubber && (
          <MediaScrubber
            value={here}
            duration={length}
            step={tick}
            continuous={continuous}
            onSeek={seek}
            onStep={controls.onStep}
            label={seekLabel}
            disabled={disabled}
            className="wf-scrubber"
          />
        )}
      </div>
      <div id={panelId} hidden={!panelOpen} className="wf-visualization">
        <WaterfallCurves
          {...clock}
          signals={signals}
          groups={groups}
          hidden={!panelOpen || !curves}
          searchable={searchable}
          readings={columns}
          tall={tall}
        />
        {panelOpen && !curves && (
          <WaterfallTimeline
            {...clock}
            phases={phases}
            lanes={lanes}
            activePhaseId={activePhaseId}
            onPhaseSelect={onPhaseSelect}
          />
        )}
      </div>
    </div>
  )
}
