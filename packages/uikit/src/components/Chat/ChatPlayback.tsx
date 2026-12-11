import {
  AudioLines,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "../Button";
import { Slider } from "../Slider";
import { Spinner } from "../Spinner";
import {
  ChatComposerChoice,
  type ChatComposerChoiceProps,
} from "./ChatComposerChoice";

export interface ChatPlaybackProps {
  status: "idle" | "loading" | "waiting" | "playing" | "paused" | "error";
  onPlay: () => void;
  onStop: () => void;
  onPause?: () => void;
  onResume?: () => void;
  speed?: number;
  onCycleSpeed?: () => void;
  volume?: number;
  onVolumeChange?: (value: number) => void;
  model?: ChatComposerChoiceProps;
  voice?: ChatComposerChoiceProps;
  error?: string;
  optionsError?: string;
  onRetryOptions?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}
export function ChatPlayback({
  status,
  onPlay,
  onStop,
  onPause,
  onResume,
  speed,
  onCycleSpeed,
  volume,
  onVolumeChange,
  model,
  voice,
  error,
  optionsError,
  onRetryOptions,
  open: controlled,
  onOpenChange,
  disabled = false,
}: ChatPlaybackProps) {
  const [localOpen, setLocalOpen] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const volumeButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const active = status !== "idle" && status !== "error";
  const open = controlled ?? localOpen;
  const pending = status === "loading" || status === "waiting";
  function setOpen(next: boolean) {
    if (controlled === undefined) setLocalOpen(next);
    onOpenChange?.(next);
    if (!next) setShowVolume(false);
  }
  function close() {
    if (active) onStop();
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  const triggerLabel = active ? "Close reply playback" : "Read reply aloud";
  return (
    <div
      data-chat-playback=""
      className="min-w-0 text-uikit-12 text-uikit-muted"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open && !event.defaultPrevented) {
          event.stopPropagation();
          event.preventDefault();
          close();
        }
      }}
    >
      <Button
        ref={trigger}
        type="button"
        variant="action"
        size="sm"
        icon
        aria-label={triggerLabel}
        title={triggerLabel}
        aria-pressed={status === "playing"}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onClick={() => {
          if (active) {
            close();
            return;
          }
          if (!open) setOpen(true);
          onPlay();
        }}
      >
        <AudioLines size={14} aria-hidden="true" />
      </Button>
      {open && (
        <fieldset
          id={id}
          disabled={disabled}
          aria-label="Reply playback options"
          className="m-0 flex min-w-0 flex-wrap items-center gap-1 border-0 py-1"
        >
          {active && status !== "paused" ? (
            onPause && (
              <Button
                type="button"
                size="sm"
                variant="action"
                icon
                aria-label="Pause reading reply"
                onClick={onPause}
              >
                <Pause size={13} aria-hidden="true" />
              </Button>
            )
          ) : (
            <Button
              type="button"
              size="sm"
              variant="action"
              icon
              aria-label="Play or resume reply"
              onClick={status === "paused" ? (onResume ?? onPlay) : onPlay}
            >
              <Play size={13} aria-hidden="true" />
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="action"
            icon
            aria-label="Stop reading reply"
            disabled={!active}
            onClick={() => {
              onStop();
              trigger.current?.focus({ preventScroll: true });
            }}
          >
            <Square size={12} aria-hidden="true" />
          </Button>
          {speed !== undefined && onCycleSpeed && (
            <Button
              type="button"
              variant="action"
              size="sm"
              aria-label={"Playback speed " + speed + " times"}
              onClick={onCycleSpeed}
            >
              {speed}×
            </Button>
          )}
          {volume !== undefined && onVolumeChange && (
            <div
              className="min-w-0"
              onKeyDown={(event) => {
                if (showVolume && event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setShowVolume(false);
                  volumeButton.current?.focus({ preventScroll: true });
                }
              }}
            >
              <Button
                type="button"
                size="sm"
                variant="action"
                icon
                ref={volumeButton}
                aria-label="Adjust reply volume"
                aria-expanded={showVolume}
                onClick={() => setShowVolume(!showVolume)}
              >
                {volume === 0 ? (
                  <VolumeX size={14} aria-hidden="true" />
                ) : (
                  <Volume2 size={14} aria-hidden="true" />
                )}
              </Button>
              {showVolume && (
                <Slider
                  thumbLabel="Playback volume"
                  getValueText={(n) => Math.round(n * 100) + "%"}
                  min={0}
                  max={1}
                  step={0.05}
                  value={[volume]}
                  onValueChange={([next]) => onVolumeChange(next)}
                  disabled={disabled}
                  className="mx-1 w-24"
                />
              )}
            </div>
          )}
          {model && (
            <ChatComposerChoice
              {...model}
              disabled={disabled || model.disabled}
            />
          )}
          {voice && (
            <ChatComposerChoice
              {...voice}
              disabled={disabled || voice.disabled}
            />
          )}
          <Button
            type="button"
            variant="action"
            size="sm"
            icon
            aria-label="Close playback options"
            onClick={close}
          >
            <X size={14} aria-hidden="true" />
          </Button>
          {optionsError && (
            <div role="status" className="basis-full">
              {optionsError}{" "}
              {onRetryOptions && (
                <Button
                  type="button"
                  variant="action"
                  size="sm"
                  onClick={onRetryOptions}
                >
                  Retry options
                </Button>
              )}
            </div>
          )}
        </fieldset>
      )}
      {pending && (
        <span role="status" className="inline-flex items-center gap-1">
          <Spinner aria-hidden="true" />
          {status === "waiting"
            ? "Waiting for the next paragraph…"
            : "Preparing audio…"}
        </span>
      )}
      {error && (
        <span role="status" className="block text-uikit-danger">
          {error}
        </span>
      )}
    </div>
  );
}
