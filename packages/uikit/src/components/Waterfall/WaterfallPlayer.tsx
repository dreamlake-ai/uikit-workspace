import {
  useId,
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  ChartNoAxesCombined,
  Columns3,
  Search,
  ChevronDown,
  ChevronRight,
  X,
  Columns2,
  UnfoldVertical,
  FoldVertical,
} from 'lucide-react'
import {
  MediaTransport,
  MediaScrubber,
  TransportSegments,
  useMediaKeys,
  type MediaTransportProps,
  type TransportSegment,
} from '../MediaTransport'
import { NumberPairHead } from '../NumberPair'
import { TreeSearchBar } from '../TreeView/TreeSearchBar'
import { SignalTreeRow } from './SignalTreeRow'
import { useWaterfallTree } from './hooks/useWaterfallTree'
import { signalTree, defaultExpanded, projectSignals, matchSignalNode } from './signalTree'
import { alignedTime, clampTime, pct, usePlayhead } from '../MediaTransport/usePlayhead'
import { sharedTopicPath, type WaterfallSignal, type WaterfallGroup } from './signals'

export type WaterfallView = 'curves' | 'timeline'
export type { WaterfallAxis, WaterfallGroup, WaterfallSignal } from './signals'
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
  /** Optional branches shared by the signal labels, readings and plots. */
  groups?: readonly WaterfallGroup[]
  /** Fold the panel independently from switching Curves and Timeline. */
  disclosure?: {
    expanded: boolean
    onExpandedChange: (expanded: boolean) => void
    /** Preserve direct seeking in the folded transport, if the source supports it. */
    scrubber?: boolean
  }
  /** Host controls such as playback speed. */
  leading?: ReactNode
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

const empty: readonly never[] = []
const stamp = (time: number) => time.toFixed(2) + ' s'
export function WaterfallPlayer({
  playback,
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
  const panelId = useId()
  const panelOpen = disclosure?.expanded ?? true
  const shell = useRef<HTMLDivElement>(null)
  const filter = useRef<HTMLButtonElement>(null)
  const columns = readings ?? show
  const hasTimeline = phases.length > 0 || lanes.length > 0
  const canSwitch = hasTimeline && !!signals.length
  const active = !hasTimeline ? 'curves' : !signals.length ? 'timeline' : (view ?? mode)
  const curves = active === 'curves'
  const hasLabels = curves || lanes.length > 0
  const prefix = useMemo(() => sharedTopicPath(signals), [signals])
  const nodes = useMemo(
    () => (curves && panelOpen ? signalTree(signals, groups) : []),
    [signals, groups, curves, panelOpen]
  )
  const {
    visibleData: rows,
    expandedItems,
    toggleItem,
    renderLabel,
    hasActiveSearch,
    searchProps,
  } = useWaterfallTree({
    data: nodes,
    searchable,
    defaultExpanded,
    matchItem: matchSignalNode,
    project: projectSignals,
  })
  const last = useMemo(() => new Set(rows.filter((n) => n.isLast).map((n) => n.id)), [rows])
  const { isRegexValid, searchResultsCount } = searchProps
  const { surface, at, ticks, ruler, clear } = usePlayhead({
    length,
    time: here,
    step: tick,
    disabled,
    playing: controls.playing,
    onSeek,
    onStep: controls.onStep,
    onTogglePlay: controls.onTogglePlay,
    formatTime,
    formatTick,
    label: seekLabel,
    view: panelOpen ? active : 'folded',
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
    searchProps.setSearchQuery('')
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
      data-folded={!panelOpen || undefined}
      data-tall={tall}
      data-readings={columns}
      data-labels={hasLabels}
      data-prefix={!!prefix && curves}
      className={'wf-player ' + (className ?? '')}
    >
      <div className="wf-toolbar">
        {leading}
        <MediaTransport compact {...controls} disabled={disabled} />
        <div className="wf-clock" data-waterfall-time="">
          <span data-transport-time="current">{formatTime(at)}</span>
          <span aria-hidden="true">/</span>
          <span data-transport-time="duration">{formatTime(length)}</span>
        </div>
        {!panelOpen && disclosure?.scrubber ? (
          <MediaScrubber
            value={here}
            duration={length}
            step={tick}
            onSeek={seek}
            onStep={controls.onStep}
            label={seekLabel}
            disabled={disabled}
            className="wf-scrubber"
          />
        ) : (
          <span className="wf-spacer" />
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
      {curves && panelOpen && search && searchable && (
        <div
          className="wf-search"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              closeFilter()
            }
          }}
        >
          <TreeSearchBar
            {...searchProps}
            inputRef={input}
            inputLabel="Search topics"
            className="wf-query"
            showResultCount={false}
          />
          <span role="status">
            {!isRegexValid
              ? 'Invalid pattern'
              : hasActiveSearch
                ? searchResultsCount + (searchResultsCount === 1 ? ' match' : ' matches')
                : ''}
          </span>
        </div>
      )}
      <div className="wf-window" id={panelId} hidden={!panelOpen}>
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
                        {search ? <X size={13} /> : <Search size={14} />}
                      </button>
                    )}
                    <span className="wf-prefix" title={prefix || 'Signals'}>
                      {prefix || 'Signals'}
                    </span>
                    {columns && <NumberPairHead label="" variant="insert" />}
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
              rows.map((node) => (
                <SignalTreeRow
                  key={node.id}
                  node={node}
                  last={last}
                  expanded={expandedItems.has(node.id)}
                  toggle={toggleItem}
                  highlight={renderLabel}
                  at={at}
                  duration={length || 1}
                  readings={columns}
                  selection={node.kind !== 'group' ? chosen[node.row.id] : undefined}
                  onAxis={chooseAxis}
                />
              ))
            ) : (
              <div className="wf-empty" role="status">
                {hasActiveSearch
                  ? isRegexValid
                    ? 'No matching signals'
                    : 'Check your regular expression'
                  : 'No samples'}
              </div>
            )
          ) : (
            <div className="wf-phases">
              {phases.length > 0 && (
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
              )}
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
