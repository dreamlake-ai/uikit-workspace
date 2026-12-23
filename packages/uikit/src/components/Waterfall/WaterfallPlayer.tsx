import { useCallback, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ChartNoAxesCombined,
  Columns3,
  ListFilter,
  X,
  Columns2,
  UnfoldVertical,
  FoldVertical,
} from 'lucide-react'
import {
  MediaTransport,
  TransportSegments,
  useMediaKeys,
  type MediaTransportProps,
  type TransportSegment,
} from '../MediaTransport'
import { NumberPairHead } from '../NumberPair'
import { SignalStrip } from './SignalStrip'
import { alignedTime, clampTime, pct, usePlayhead } from '../MediaTransport/usePlayhead'
import { matchesSignal, sharedTopicPath, type WaterfallSignal } from './signals'

export type WaterfallView = 'curves' | 'timeline'
export type { WaterfallAxis, WaterfallSignal } from './signals'
export type WaterfallPlayback = Omit<MediaTransportProps, 'timeline'> & {
  currentTime: number
  duration: number
  onSeek: (time: number) => void
  step?: number
  seekLabel?: string
  formatTime?: (time: number) => string
  formatTick?: (time: number) => string
}
export interface WaterfallPlayerProps {
  playback: WaterfallPlayback
  signals?: readonly WaterfallSignal[]
  /** Named phases use the same seconds as the signals. */
  phases?: readonly TransportSegment[]
  /** Optional additional rows of events in the timeline. */
  lanes?: readonly { id: string; label: string; intervals: readonly TransportSegment[] }[]
  /** The initial view when both phases and signals are present. */
  defaultView?: WaterfallView
  view?: WaterfallView
  onViewChange?: (view: WaterfallView) => void
  /** An action can run a phase rather than simply seeking to its start. */
  onPhaseSelect?: (phase: TransportSegment) => void
  activePhaseId?: string | null
  /** Allow the user to show or hide measured and target values. */
  readings?: boolean
  defaultReadings?: boolean
  onReadingsChange?: (show: boolean) => void
  /** Use the host's keyboard handling, e.g. in a 3D scene. */
  keyboard?: boolean
  /** Taller plots keep all labels and numbers on one line. */
  defaultTall?: boolean
  searchable?: boolean
  /** Extra controls at the end of the playback row. */
  tools?: ReactNode
  className?: string
  'aria-label'?: string
}

const empty: readonly WaterfallSignal[] = []
const stamp = (time: number) => time.toFixed(2) + ' s'
export function WaterfallPlayer({
  playback,
  signals = empty,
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
    step = 0.01,
    formatTime = stamp,
    formatTick,
    seekLabel = 'Seek',
    ...controls
  } = playback
  const length = Number.isFinite(duration) && duration > 0 ? duration : 0
  const tick = Number.isFinite(step) && step > 0 ? step : 0.01
  const disabled = controls.disabled || length === 0
  const here = clampTime(currentTime, length)
  const [mode, setMode] = useState(defaultView)
  const [tall, setTall] = useState(defaultTall)
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const chooseAxis = useCallback(
    (id: string, key: string) => setChosen((before) => ({ ...before, [id]: key })),
    []
  )
  const [show, setShow] = useState(defaultReadings)
  const input = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState(false)
  const [query, setQuery] = useState('')
  const shell = useRef<HTMLDivElement>(null)
  const filter = useRef<HTMLButtonElement>(null)
  const columns = readings ?? show
  const canSwitch = !!phases.length && !!signals.length
  const active = !phases.length ? 'curves' : !signals.length ? 'timeline' : (view ?? mode)
  const curves = active === 'curves'
  const hasLabels = curves || lanes.length > 0
  const prefix = useMemo(() => sharedTopicPath(signals), [signals])
  const rows = useMemo(
    () => signals.filter((s) => (query.trim() ? matchesSignal(s, query) : !s.collapsed)),
    [signals, query]
  )
  const { surface, at, ticks, ruler, clear } = usePlayhead({
    length,
    time: here,
    step: tick,
    disabled,
    playing: controls.playing,
    onSeek,
    onTogglePlay: controls.onTogglePlay,
    formatTime,
    formatTick,
    label: seekLabel,
    view: active,
  })
  const selectView = (next: WaterfallView) => {
    if (next === active) return
    setMode(next)
    clear()
    onViewChange?.(next)
  }
  const seek = (t: number) => {
    if (!disabled) onSeek(alignedTime(t, length, tick))
  }
  const nudge = (direction: -1 | 1) => seek(here + direction * tick)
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
  const closeFilter = () => {
    setSearch(false)
    setQuery('')
    filter.current?.focus()
  }
  return (
    <div
      ref={shell}
      role="group"
      aria-label={label}
      data-waterfall=""
      data-waterfall-player=""
      data-view={active}
      data-tall={tall}
      data-readings={columns}
      data-labels={hasLabels}
      data-prefix={!!prefix && curves}
      className={'wf-player ' + (className ?? '')}
    >
      <div className="wf-toolbar">
        <MediaTransport compact {...controls} disabled={disabled} />
        <div className="wf-clock" data-waterfall-time="">
          <span data-transport-time="current">{formatTime(at)}</span>
          <span aria-hidden="true">/</span>
          <span data-transport-time="duration">{formatTime(length)}</span>
        </div>
        <span className="wf-spacer" />
        {curves && (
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
        {curves && (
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
        {canSwitch && (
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
        {tools}
      </div>
      <div className="wf-window">
        <div
          className="wf-surface"
          style={{ '--wf-position': pct(at, length || 1) } as CSSProperties}
          {...surface}
        >
          {curves && prefix && <div className="wf-compact-prefix">{prefix}</div>}
          <div className="wf-heading" data-waterfall-header="">
            {hasLabels && (
              <div className="wf-head">
                {curves ? (
                  <>
                    {searchable && (
                      <button
                        className="wf-tool"
                        type="button"
                        ref={filter}
                        onClick={() => {
                          if (search) closeFilter()
                          else {
                            setSearch(true)
                            requestAnimationFrame(() => input.current?.focus())
                          }
                        }}
                        aria-expanded={search}
                        aria-label={search ? 'Clear filter' : 'Filter signals'}
                        title={search ? 'Clear filter' : 'Filter signals'}
                      >
                        {search ? <X size={13} /> : <ListFilter size={14} />}
                      </button>
                    )}
                    {search ? (
                      <input
                        type="search"
                        aria-label="Search topics"
                        ref={input}
                        placeholder="Filter topics"
                        value={query}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') closeFilter()
                        }}
                        onChange={(e) => setQuery(e.currentTarget.value)}
                      />
                    ) : (
                      <>
                        <span className="wf-prefix" title={prefix || 'Signals'}>
                          {prefix || 'Signals'}
                        </span>
                        {columns && <NumberPairHead label="" variant="insert" />}
                      </>
                    )}
                  </>
                ) : (
                  <span className="wf-prefix">Phases</span>
                )}
              </div>
            )}
            {ruler}
          </div>
          {curves ? (
            rows.length ? (
              rows.map((row) => (
                <SignalStrip
                  row={row}
                  at={at}
                  key={row.id}
                  from={0}
                  to={length || 1}
                  readings={columns}
                  selection={chosen[row.id]}
                  onAxis={chooseAxis}
                />
              ))
            ) : (
              <div className="wf-empty" role="status">
                {query ? 'No matching signals' : 'No samples'}
              </div>
            )
          ) : (
            <div className="wf-phases">
              <div className="wf-lane">
                {hasLabels && <span className="wf-lane-title">Action</span>}
                <TransportSegments
                  segments={phases}
                  currentTime={at}
                  duration={length}
                  disabled={disabled}
                  activeId={activePhaseId}
                  onSelect={onPhaseSelect ?? ((s) => seek(s.start))}
                  aria-label="Phases"
                />
              </div>
              {lanes.map((l) => (
                <div className="wf-lane" key={l.id}>
                  <span className="wf-lane-title">{l.label}</span>
                  <TransportSegments
                    segments={l.intervals}
                    currentTime={at}
                    duration={length}
                    disabled={disabled}
                    onSelect={(s) => seek(s.start)}
                    aria-label={l.label}
                  />
                </div>
              ))}
            </div>
          )}
          {length > 0 && (!curves || rows.length > 0) && (
            <div className="wf-gridlines" aria-hidden="true">
              {curves &&
                ticks.slice(1, -1).map((t) => <i key={t} style={{ left: pct(t, length) }} />)}
              <i className="wf-cursor" data-waterfall-cursor="" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
