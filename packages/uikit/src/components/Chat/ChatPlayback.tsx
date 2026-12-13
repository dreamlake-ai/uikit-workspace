import {
  AudioLines,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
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
  /** Place the action in an existing message footer while settings stay in this panel. */
  renderTrigger?: (trigger: ReactElement) => ReactNode;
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
  renderTrigger,
}: ChatPlaybackProps) {
  const [localOpen, setLocalOpen] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const volumeHost = useRef<HTMLDivElement>(null);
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
  useEffect(() => {
    if (!showVolume) return;
    const dismiss = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !volumeHost.current?.contains(event.target)
      )
        setShowVolume(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [showVolume]);
  const triggerLabel = active ? "Close reply playback" : "Read reply aloud";
  const triggerButton = (
    <Button
      ref={trigger}
      type="button"
      variant="action"
      size="sm"
      icon
      aria-label={triggerLabel}
      title={triggerLabel}
      data-chat-playback-trigger=""
      data-playing={status === "playing" || undefined}
      className="size-6 p-0 text-uikit-muted hover:text-uikit-ink aria-expanded:opacity-100 data-[playing]:text-uikit-accent pointer-coarse:size-9 [&_svg]:size-[14px]"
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
  );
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
      {renderTrigger ? renderTrigger(triggerButton) : triggerButton}
      {open && (
        <fieldset
          id={id}
          disabled={disabled}
          aria-label="Reply playback options"
          data-chat-playback-options=""
          className="m-0 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-0 py-1 text-uikit-muted [&_[data-slot=slider-range]]:bg-current [&_[data-slot=slider-thumb]]:bg-current"
        >
          <div className="inline-flex items-center gap-1">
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
          </div>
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
              ref={volumeHost}
              onBlur={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null,
                  )
                )
                  setShowVolume(false);
              }}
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
