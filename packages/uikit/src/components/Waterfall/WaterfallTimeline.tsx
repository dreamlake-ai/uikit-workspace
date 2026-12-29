import type { CSSProperties } from 'react'
import { TransportSegments, type TransportSegment, type TimelineBlockProps } from '../MediaTransport'
import { clampTime } from '../MediaTransport/usePlayhead'
import { WaterfallPanel, safeDuration, type WaterfallTimeProps } from './WaterfallPanel'

export interface WaterfallTimelineProps extends WaterfallTimeProps, TimelineBlockProps {
  /** Trailing space after the ruler and all lanes, in pixels or a CSS length. */
  timelinePadding?: CSSProperties['paddingInlineEnd']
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
  blockPalette,
  renderSegment,
  ...panel
}: WaterfallTimelineProps) {
  const duration = safeDuration(panel.duration)
  const disabled = panel.disabled || !duration
  const labelled = lanes.length > 0 || !!panel.userActions
  const select = (phase: TransportSegment) => {
    if (disabled) return
    const t = clampTime(phase.start, duration)
    panel.userActions?.record(t, 'Seek', phase.label)
    panel.onSeek(t)
  }
  return (
    <WaterfallPanel
      {...panel}
      view="timeline"
      header={
        labelled ? (
          <div className="wf-head">
            <span className="wf-prefix">{panel.userActions ? 'Time' : 'Phases'}</span>
          </div>
        ) : undefined
      }
    >
      {(at) => (
        <div className="wf-phases">
          {phases.length > 0 && (
            <div className="wf-lane">
              {labelled && <span className="wf-lane-title">{panel.userActions ? 'Phases' : 'Action'}</span>}
              <TransportSegments
                segments={phases}
                blockPalette={blockPalette}
                renderSegment={renderSegment}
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
                blockPalette={blockPalette}
                renderSegment={renderSegment}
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
