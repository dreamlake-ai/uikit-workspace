import { TransportSegments, type TransportSegment } from '../MediaTransport'
import { clampTime } from '../MediaTransport/usePlayhead'
import { WaterfallPanel, safeDuration, type WaterfallTimeProps } from './WaterfallPanel'

export interface WaterfallTimelineProps extends WaterfallTimeProps {
  phases?: readonly TransportSegment[]
  lanes?: readonly {
    id: string
    label: string
    intervals: readonly TransportSegment[]
  }[]
  /** A simulator may run a phase. Scrubbing always calls onSeek. */
  onPhaseSelect?: (phase: TransportSegment) => void
  activePhaseId?: string | null
  className?: string
  'aria-label'?: string
}

/** Named time intervals without signals, search state or playback buttons. */
export function WaterfallTimeline({
  phases = [],
  lanes = [],
  onPhaseSelect,
  activePhaseId,
  ...panel
}: WaterfallTimelineProps) {
  const duration = safeDuration(panel.duration)
  const disabled = panel.disabled || !duration
  const labelled = lanes.length > 0
  const select = (phase: TransportSegment) => {
    if (!disabled) panel.onSeek(clampTime(phase.start, duration))
  }
  return (
    <WaterfallPanel
      {...panel}
      view="timeline"
      header={
        labelled ? (
          <div className="wf-head">
            <span className="wf-prefix">Phases</span>
          </div>
        ) : undefined
      }
    >
      {(at) => (
        <div className="wf-phases">
          {phases.length > 0 && (
            <div className="wf-lane">
              {labelled && <span className="wf-lane-title">Action</span>}
              <TransportSegments
                segments={phases}
                currentTime={at}
                duration={duration}
                disabled={disabled}
                activeId={activePhaseId}
                onSelect={onPhaseSelect ?? select}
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
                duration={duration}
                disabled={disabled}
                onSelect={select}
                aria-label={l.label}
              />
            </div>
          ))}
        </div>
      )}
    </WaterfallPanel>
  )
}
