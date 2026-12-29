import { usePanelBounds } from "./hooks/usePanelBounds";
import { createPortal } from "react-dom";
import {
  memo,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type ReactElement,
} from "react";
import {
  ChartNoAxesCombined,
  Columns3,
  ChevronDown,
  ChevronRight,
  Columns2,
  UnfoldVertical,
  FoldVertical,
} from "lucide-react";
import {
  MediaTransport,
  MediaScrubber,
  useMediaKeys,
  type MediaTransportProps,
} from "../MediaTransport";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../Tooltip";
import { adjacentStep } from "../../lib/adjacentStep";
import { clampTime } from "../MediaTransport/usePlayhead";
import { WaterfallCurves, type WaterfallCurvesProps } from "./WaterfallCurves";
import {
  WaterfallTimeline,
  type WaterfallTimelineProps,
} from "./WaterfallTimeline";
import {
  safeDuration,
  safeStep,
  stamp,
  type WaterfallTimeProps,
} from "./WaterfallPanel";

export { createUserActions, type UserActions, type UserAction, type UserActionPlugins } from "./UserActions";
export { WaterfallCurves, type WaterfallCurvesProps } from "./WaterfallCurves";
export {
  WaterfallTimeline,
  type WaterfallTimelineProps,
} from "./WaterfallTimeline";
export type { WaterfallTimeProps } from "./WaterfallPanel";
export {
  sampleSpan,
  type WaterfallAxis,
  type WaterfallGroup,
  type WaterfallSignal,
} from "./signals";
export type WaterfallView = "curves" | "timeline";
export type WaterfallPlayback = Omit<MediaTransportProps, "timeline"> &
  Omit<WaterfallTimeProps, "userActions" | "actionPlugins"> & {
    /** The host applies the rate to elapsed time. Seeking and stepping stay in source seconds. */
    playbackRate?: number;
    /** Supply this handler to show the speed selector. */
    onPlaybackRateChange?: (rate: number) => void;
    playbackRates?: readonly number[];
  };
export interface WaterfallPlayerProps
  extends
    Partial<
      Pick<
        WaterfallCurvesProps,
        "signals" | "groups" | "searchable" | "readings"
      >
    >,
    Pick<
      WaterfallTimelineProps,
      "phases" | "lanes" | "onPhaseSelect" | "activePhaseId" | "userActions" | "timelinePadding" | "actionPlugins" | "blockPalette" | "renderSegment"
    > {
  playback: WaterfallPlayback;
  /** Attach the transport to the panel or leave a gap for a separate control bar. */
  transport?: "attached" | "detached";
  /** Open height for curves, upper bound for fixed-height timeline rows. */
  height?: CSSProperties["height"];
  /** Drag the top edge for a bottom dock, or the bottom edge for an inline player. */
  resizeEdge?: "top" | "bottom";
  /** Optional drag limit in pixels for a player inside a smaller host. */
  resizeMaxHeight?: number;
  /** Fold the panel independently from switching Curves and Timeline. */
  disclosure?: {
    expanded: boolean;
    onExpandedChange: (expanded: boolean) => void;
    /** Preserve direct seeking in the folded transport, if the source supports it. */
    scrubber?: boolean;
  };
  /** Extra controls before the playback buttons. */
  leading?: ReactNode;
  /** The initial view when both phases and signals are present. */
  defaultView?: WaterfallView;
  view?: WaterfallView;
  onViewChange?: (view: WaterfallView) => void;
  defaultReadings?: boolean;
  onReadingsChange?: (show: boolean) => void;
  /** Use the host's keyboard handling, e.g. in a 3D scene. */
  keyboard?: boolean;
  /** Taller plots keep all labels and numbers on one line. */
  defaultTall?: boolean;
  /** Render the same playback controls above a host canvas in both states. */
  transportHost?: HTMLElement | null;
  viewTools?: ReactNode;
  /** Extra controls at the end of the playback row. */
  tools?: ReactNode;
  className?: string;
  "aria-label"?: string;
}

function ControlHint({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const defaultRates = [0.25, 0.5, 1, 1.5, 2];
// Avoid rebuilding the menu on every frame of playback.
const PlaybackSpeed = memo(function PlaybackSpeed({
  rate,
  rates,
  onChange,
  disabled,
}: {
  rate: number;
  rates: readonly number[];
  onChange: (rate: number) => void;
  disabled: boolean;
}) {
  return (
    <label className="wf-rate">
      <ControlHint label="Playback speed">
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
      </ControlHint>
      <ChevronDown aria-hidden="true" size={12} />
    </label>
  );
});

const empty: readonly never[] = [];
/** Convenience composition. Each panel also works alone under an existing transport. */
export function WaterfallPlayer({
  playback,
  transport = "detached",
  height,
  resizeEdge,
  resizeMaxHeight,
  signals = empty,
  groups = empty,
  disclosure,
  leading,
  userActions,
  actionPlugins,
  blockPalette,
  renderSegment,
  phases = [],
  lanes = [],
  timelinePadding,
  defaultView = "curves",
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
  transportHost,
  viewTools,
  tools,
  className,
  "aria-label": label = "Playback waterfall",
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
    seekLabel = "Seek",
    playbackRate = 1,
    playbackRates = defaultRates,
    onPlaybackRateChange,
    ...transportControls
  } = playback;
  const length = safeDuration(duration);
  const tick = safeStep(step);
  const disabled = transportControls.disabled || length === 0;
  const here = clampTime(currentTime, length);
  // Only callbacks originating in the player are logged. Host clock updates
  // (including autonomous pauses and catch-up after a seek) are silent.
  const controls: MediaTransportProps = userActions ? {
    ...transportControls,
    onTogglePlay: () => {
      if (!playback.playing && here >= length) userActions.reset("Replay");
      else userActions.record(here, playback.playing ? "Pause" : "Play");
      playback.onTogglePlay();
    },
    onStep: playback.onStep && ((dir) => {
      userActions.record(here, dir > 0 ? "Step forward" : "Step back");
      playback.onStep!(dir);
    }),
    onSkip: playback.onSkip && ((end) => {
      userActions.record(end === "start" ? 0 : length, end === "start" ? "Go to start" : "Go to end", "From " + formatTime(here));
      playback.onSkip!(end);
    }),
    onStop: playback.onStop && (() => {
      userActions.reset("Stop", "From " + formatTime(here));
      playback.onStop!();
    }),
  } : transportControls;
  const [mode, setMode] = useState(defaultView);
  const [tall, setTall] = useState(defaultTall);
  const [show, setShow] = useState(defaultReadings);
  const panelId = useId();
  const panelOpen = disclosure?.expanded ?? true;
  const [sizes, setSizes] = useState<Partial<Record<WaterfallView, number>>>(
    {},
  );
  const drag = useRef<{ y: number; start: number; id: number } | null>(null);
  const shell = useRef<HTMLDivElement>(null);
  const columns = readings ?? show;
  const hasTimeline = phases.length > 0 || lanes.length > 0 || !!userActions;
  const canSwitch = hasTimeline && !!signals.length;
  const active = !hasTimeline
    ? "curves"
    : !signals.length
      ? "timeline"
      : (view ?? mode);
  const curves = active === "curves";
  const size = resizeEdge && sizes[active];
  const fixed = panelOpen && (size != null || height != null);
  const { min, max, current } = usePanelBounds(
    shell,
    !!resizeEdge && panelOpen,
    !curves,
    resizeMaxHeight,
  );
  const sign = resizeEdge === "top" ? -1 : 1;
  function resize(value: number) {
    const next = Math.max(min, Math.min(Math.round(value), max));
    setSizes((prev) => ({ ...prev, [active]: next }));
  }
  const clock: WaterfallTimeProps = {
    userActions,
    actionPlugins,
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
  };
  const selectView = (next: WaterfallView) => {
    if (next === active) return;
    setMode(next);
    onViewChange?.(next);
  };
  const seek = (t: number) => {
    if (disabled) return;
    const at = clampTime(t, length);
    userActions?.record(at, "Seek", "From " + formatTime(here));
    onSeek(at);
  };
  const nudge = (direction: -1 | 1) =>
    seek(adjacentStep(here, direction, tick, 0, length));
  const skip = (end: "start" | "end") => seek(end === "end" ? length : 0);
  useMediaKeys(
    shell,
    keyboard && !disabled
      ? {
          onTogglePlay: controls.onTogglePlay,
          onStep: controls.onStep ?? nudge,
          onSkip: controls.onSkip ?? skip,
        }
      : {},
  );
  const viewSwitch = canSwitch && (panelOpen || transportHost) && (
    <div className="wf-switch" role="group" aria-label="Waterfall view">
      {(["curves", "timeline"] as const).map((v) => {
        const Icon = v === "curves" ? ChartNoAxesCombined : Columns3;
        const name = v === "curves" ? "Curves" : "Timeline";
        return (
          <ControlHint key={v} label={name}>
            <button
              type="button"
              aria-pressed={active === v}
              aria-label={name}
              onClick={() => {
                selectView(v);
                if (!panelOpen) disclosure?.onExpandedChange(true);
              }}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{name}</span>
            </button>
          </ControlHint>
        );
      })}
    </div>
  );
  const playbackRow = (
    <>
      <div className="wf-transport" data-waterfall-transport="">
        {leading}
        <MediaTransport compact {...controls} disabled={disabled} />
      </div>
      <div className="wf-playback-status">
        {onPlaybackRateChange && (
          <PlaybackSpeed
            rate={playbackRate}
            rates={playbackRates}
            onChange={(value) => {
              userActions?.record(here, "Speed " + value + "×");
              onPlaybackRateChange(value);
            }}
            disabled={disabled}
          />
        )}
        <div className="wf-clock" data-waterfall-time="">
          {/* While expanded, the ruler owns the transport's preview time. */}
          <span
            data-waterfall-current=""
            data-transport-time={panelOpen ? undefined : "current"}
          >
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
          <ControlHint label={panelOpen ? "Collapse waterfall" : "Expand waterfall"}>
            <button
              type="button"
              className="wf-tool"
              aria-expanded={panelOpen}
              aria-controls={panelId}
              aria-label={panelOpen ? "Collapse waterfall" : "Expand waterfall"}
              onClick={() => disclosure.onExpandedChange(!panelOpen)}
            >
              {panelOpen ? (
                <ChevronDown aria-hidden size={16} />
              ) : (
                <ChevronRight aria-hidden size={16} />
              )}
            </button>
          </ControlHint>
        )}
      </div>
      {(transportHost || !panelOpen) && disclosure?.scrubber && (
        <MediaScrubber
          value={here}
          duration={length}
          step={tick}
          continuous={continuous}
          onSeek={onSeek}
          onSeekCommit={userActions && ((at, from) => userActions.record(at, "Seek", "From " + formatTime(from)))}
          onStep={controls.onStep}
          label={seekLabel}
          disabled={disabled}
          className="wf-scrubber"
        />
      )}
    </>
  );
  return (
    <div
      ref={shell}
      role="group"
      aria-label={label}
      data-waterfall=""
      data-waterfall-player=""
      data-transport-placement={transport}
      data-fixed-height={fixed || undefined}
      style={
        fixed
          ? {
              height:
                size != null ? Math.max(min, Math.min(size, max)) : height,
            }
          : undefined
      }
      data-view={active}
      data-folded={!panelOpen || undefined}
      data-tall={tall}
      data-readings={columns}
      data-floating={transportHost ? "" : undefined}
      className={"wf-player " + (className ?? "")}
    >
      {resizeEdge && panelOpen && (
        <div
          role="separator"
          tabIndex={0}
          aria-label="Resize Waterfall"
          aria-orientation="horizontal"
          aria-valuemin={Math.min(min, current)}
          aria-valuemax={Math.max(max, current)}
          aria-valuenow={current}
          title="Drag to resize · Double-click to reset"
          className="wf-resizer"
          data-edge={resizeEdge}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              y: e.clientY,
              start: shell.current!.offsetHeight,
              id: e.pointerId,
            };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d?.id === e.pointerId)
              resize(d.start + sign * (e.clientY - d.y));
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onDoubleClick={() =>
            setSizes((prev) => ({ ...prev, [active]: undefined }))
          }
          onKeyDown={(e) => {
            if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key))
              return;
            e.preventDefault();
            e.stopPropagation();
            resize(
              e.key === "Home"
                ? min
                : e.key === "End"
                  ? Infinity
                  : shell.current!.offsetHeight +
                    sign * (e.key === "ArrowUp" ? -16 : 16),
            );
          }}
        />
      )}
      {(!transportHost || (panelOpen && (curves || !!viewTools))) && (
        <div className="wf-toolbar">
          <div className="wf-view-tools">
            {!transportHost && viewSwitch}
            {curves && panelOpen && (
              <ControlHint label={tall ? "Compact curves" : "Taller curves"}>
                <button
                  type="button"
                  className="wf-tool"
                  aria-label="Taller curves"
                  aria-pressed={tall}
                  onClick={() => setTall(!tall)}
                >
                  {tall ? (
                    <FoldVertical aria-hidden="true" size={15} />
                  ) : (
                    <UnfoldVertical aria-hidden="true" size={15} />
                  )}
                </button>
              </ControlHint>
            )}
            {curves && panelOpen && (
              <ControlHint label={columns ? "Hide readings" : "Show readings"}>
                <button
                  type="button"
                  className="wf-tool wf-eye"
                  aria-label="Show readings"
                  aria-pressed={columns}
                  onClick={() => {
                    setShow(!columns);
                    onReadingsChange?.(!columns);
                  }}
                >
                  <Columns2 size={15} aria-hidden="true" />
                  <span>Readings</span>
                </button>
              </ControlHint>
            )}
            {viewTools}
          </div>
          {!transportHost && playbackRow}
        </div>
      )}
      {transportHost &&
        createPortal(
          <div className="wf-player float-player">
            <div className="wf-toolbar">
              {viewSwitch}
              {/* Clear the 22 px scrubber and the 6 px gap above the buttons. */}
              <TooltipProvider sideOffset={disclosure?.scrubber ? 34 : undefined}>
                {playbackRow}
              </TooltipProvider>
            </div>
          </div>,
          transportHost,
        )}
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
            blockPalette={blockPalette}
            renderSegment={renderSegment}
            lanes={lanes}
            timelinePadding={timelinePadding}
            activePhaseId={activePhaseId}
            onPhaseSelect={onPhaseSelect && ((segment) => {
              userActions?.record(segment.start, "Run " + segment.label);
              onPhaseSelect(segment);
            })}
          />
        )}
      </div>
    </div>
  );
}
