import { useRef, useState, type CSSProperties } from "react";
import { cn } from "../../lib/utils";
import {
  TransportButton,
  PhaseTrack,
  type TransportSegment,
  type TimelineBlockProps,
  useMediaKeys,
  PlaySharp,
  PauseSharp,
  SkipBackSharp,
  SkipForwardSharp,
} from "../MediaTransport";
import { Popover, PopoverTrigger, PopoverContent } from "../Popover";
import { Slider } from "../Slider";

import type { WaterfallTimeProps } from "../Waterfall/WaterfallPanel";

export interface TimelineProps extends TimelineBlockProps, Pick<WaterfallTimeProps, "userActions" | "actionPlugins"> {
  /** Current frame or time. The caller owns the playback clock. */
  value: number;
  onValueChange: (value: number) => void;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  min?: number;
  max: number;
  step?: number;
  /** Accessible name for this timeline and its seek control. */
  label?: string;
  /** Speed multiplier; the caller applies it to its playback clock. */
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  playbackRates?: readonly number[];
  formatValue?: (value: number) => string;

  /** Trailing space after the segmented ruler and rows, in pixels or a CSS length. */
  timelinePadding?: CSSProperties["paddingInlineEnd"];
  /** Named intervals on the source clock. */
  segments?: readonly TransportSegment[];
  activeSegmentId?: string | null;
  /** Override the default jump to the start of the selected interval. */
  onSegmentSelect?: (segment: TransportSegment) => void;
  /** Scrubbing, stepping and jumping pause playback by default. */
  pauseOnSeek?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Controlled playback bar: transport, seek track, readout and scoped keys.
 * Multiple timelines can coexist; no global keyboard listener or playback timer.
 */
export function Timeline({
  value,
  onValueChange,
  playing,
  onPlayingChange,
  min = 0,
  max,
  step = 1,
  label = "Timeline",
  playbackRate = 1,
  onPlaybackRateChange,
  playbackRates = [0.25, 0.5, 1, 1.5, 2],
  formatValue = String,
  segments,
  blockPalette,
  renderSegment,
  userActions,
  actionPlugins,
  timelinePadding,
  activeSegmentId,
  onSegmentSelect,
  pauseOnSeek = true,
  disabled = false,
  className,
}: TimelineProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [speedOpen, setSpeedOpen] = useState(false);
  const invalid =
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    max <= min ||
    !Number.isFinite(step) ||
    step <= 0 ||
    !Number.isFinite(value);
  const blocked = disabled || invalid;
  const segmented = !invalid && (!!segments?.length || !!userActions);
  const start = Number.isFinite(min) ? min : 0;
  const end = !invalid ? max : start;
  const current = invalid ? start : Math.max(min, Math.min(max, value));
  const seek = (next: number) => {
    if (blocked) return;
    if (pauseOnSeek) onPlayingChange(false);
    const snapped = Number(
      (min + Math.round((next - min) / step) * step).toPrecision(12),
    );
    onValueChange(next >= max ? max : Math.max(min, Math.min(max, snapped)));
  };
  const toggle = () => {
    if (!blocked) onPlayingChange(!playing);
  };
  const move = (direction: -1 | 1) => seek(current + direction * step);
  const skip = (to: "start" | "end") => {
    if (blocked) return;
    if (pauseOnSeek) onPlayingChange(false);
    onValueChange(to === "start" ? min : max);
  };
  useMediaKeys(
    ref,
    blocked ? {} : { onTogglePlay: toggle, onStep: move, onSkip: skip },
  );
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      tabIndex={blocked ? -1 : 0}
      data-timeline=""
      data-segmented={segmented ? "" : undefined}
      aria-disabled={blocked || undefined}
      className={cn(
        "min-w-0 w-full text-uikit-ink outline-none focus-visible:ring-2 focus-visible:ring-uikit-ink",
        className,
      )}
    >
      <div
        className="flex min-w-0 items-center gap-1.5"
        data-timeline-controls=""
      >
        <TransportButton
          label="Go to start (Home)"
          onClick={() => skip("start")}
          disabled={blocked}
          className="bg-uikit-ink-5"
        >
          <SkipBackSharp size={15} />
        </TransportButton>
        <TransportButton
          label={playing ? "Pause (Space)" : "Play (Space)"}
          aria-pressed={playing}
          onClick={toggle}
          disabled={blocked}
          className="bg-uikit-ink-5"
        >
          {playing ? <PauseSharp size={14} /> : <PlaySharp size={14} />}
        </TransportButton>
        <TransportButton
          label="Go to end (End)"
          onClick={() => skip("end")}
          disabled={blocked}
          className="bg-uikit-ink-5"
        >
          <SkipForwardSharp size={15} />
        </TransportButton>
        {segmented ? (
          <div data-timeline-readout="">
            <span className="frame-long">
              {formatValue(current)} / {formatValue(end)}
            </span>
            <span className="frame-short" aria-hidden="true">
              {current} / {end}
            </span>
          </div>
        ) : (
          <div
            className="min-w-0 flex-1 px-1"
            data-timeline-track=""
            data-dragging={dragging || undefined}
            onPointerDownCapture={(event) => {
              if (
                !blocked &&
                !(event.target as Element).closest("[data-transport-segment]")
              )
                setDragging(true);
            }}
            onPointerUpCapture={() => setDragging(false)}
            onPointerCancelCapture={() => setDragging(false)}
            onLostPointerCapture={() => setDragging(false)}
          >
            <Slider
              value={[current]}
              min={start}
              max={end}
              step={invalid ? 1 : step}
              onValueChange={([next]) => seek(next)}
              disabled={blocked}
              thumbLabel={`${label} position`}
              getValueText={formatValue}
              className={cn(
                "h-[30px] cursor-ew-resize [&_[data-slot=slider-thumb]]:h-3 [&_[data-slot=slider-thumb]]:w-2 [&_[data-slot=slider-thumb]]:rounded-[3px] [&_[data-slot=slider-thumb]]:hover:scale-100",
                dragging &&
                  "cursor-grabbing [&_[data-slot=slider-thumb]]:cursor-grabbing",
              )}
              onKeyDownCapture={(event) => {
                if (blocked || (event.key !== "Home" && event.key !== "End"))
                  return;
                event.preventDefault();
                skip(event.key === "Home" ? "start" : "end");
              }}
            />
          </div>
        )}
        {onPlaybackRateChange && (
          <Popover
            open={speedOpen}
            onOpenChange={setSpeedOpen}
            side="top"
            align="end"
            showArrow
          >
            <PopoverTrigger
              disabled={blocked}
              aria-label="Playback speed"
              className="h-[30px] min-w-11 shrink-0 rounded-[6px] border-0 bg-uikit-ink-5 px-2 text-xs tabular-nums text-uikit-ink outline-none focus-visible:ring-2 focus-visible:ring-uikit-ink"
            >
              {playbackRate}×
            </PopoverTrigger>
            <PopoverContent
              aria-label="Playback speed options"
              className="w-auto min-w-28 p-1"
            >
              <div role="group" aria-label="Speed">
                {playbackRates
                  .filter((rate) => Number.isFinite(rate) && rate > 0)
                  .map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      aria-pressed={rate === playbackRate}
                      className={cn(
                        "block w-full rounded px-3 py-2 text-left text-sm hover:bg-uikit-ink-5 focus-visible:outline-uikit-ink",
                        rate === playbackRate && "text-uikit-accent",
                      )}
                      onClick={() => {
                        onPlaybackRateChange(rate);
                        setSpeedOpen(false);
                      }}
                    >
                      {rate}×
                    </button>
                  ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
      {segmented ? (
        <div data-timeline-track="">
          <PhaseTrack
            segments={segments ?? []}
            blockPalette={blockPalette}
            renderSegment={renderSegment}
            userActions={userActions}
            actionPlugins={actionPlugins}
            timelinePadding={timelinePadding}
            origin={start}
            duration={end - start}
            currentTime={current}
            step={step}
            formatTime={formatValue}
            seekLabel={label + " position"}
            unit=""
            activeId={activeSegmentId}
            disabled={blocked}
            playing={playing}
            onSeek={seek}
            onTogglePlay={toggle}
            onSelect={onSegmentSelect ?? ((s) => seek(s.start))}
          />
        </div>
      ) : (
        <div
          data-timeline-readout=""
          className="mt-1 text-right text-xs tabular-nums text-uikit-muted"
        >
          {formatValue(current)} / {formatValue(end)}
        </div>
      )}
    </div>
  );
}
