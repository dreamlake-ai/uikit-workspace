import { createPortal } from "react-dom";
import { useDisclosureViewport } from "./ActivityRow";
import { chatHoverItem } from "./chatItemStyles";
import { ChatHoverFallback, ChatHoverSurface } from "./ChatHoverSurface";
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
  useContext,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChatAnchoredPopup, ChatControlsEnabled } from "./ChatAnchoredPopup";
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
  /** A persistent destination outside the scrolling message list. */
  controlsHost?: HTMLElement | null;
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
  controlsHost,
  renderTrigger,
}: ChatPlaybackProps) {
  const [localOpen, setLocalOpen] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const enabled = useContext(ChatControlsEnabled);
  const volumeButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const active = status !== "idle" && status !== "error";
  const open = enabled && (controlled ?? localOpen);
  const {
    button: trigger,
    detail,
    prepareChange,
  } = useDisclosureViewport<HTMLFieldSetElement>(open);
  const pending = status === "loading" || status === "waiting";
  function setOpen(next: boolean) {
    if (!controlsHost) prepareChange(next);
    if (controlled === undefined) setLocalOpen(next);
    onOpenChange?.(next);
    if (!next) setShowVolume(false);
  }
  function close() {
    if (active) onStop();
    setOpen(false);
    const button = trigger.current;
    button?.focus({ preventScroll: true });
    // A narrow signature can collapse while its docked player stays open.
    if (
      controlsHost &&
      button &&
      button.ownerDocument.activeElement !== button
    ) {
      button
        .closest("[data-chat-message-footer]")
        ?.querySelector<HTMLButtonElement>("[data-chat-more-actions]")
        ?.focus({ preventScroll: true });
    }
  }
  useEffect(() => {
    if (!open || disabled) setShowVolume(false);
  }, [open, disabled]);
  useEffect(() => {
    if (controlsHost && open) {
      detail.current
        ?.querySelector<HTMLButtonElement>("button:enabled")
        ?.focus({ preventScroll: true });
    }
  }, [controlsHost, open, detail]);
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
      className={
        chatHoverItem +
        " size-6 p-0 text-uikit-muted hover:text-uikit-ink aria-expanded:opacity-100 data-[playing]:text-uikit-accent pointer-coarse:size-9 [&_svg]:size-[14px]"
      }
      aria-pressed={status === "playing"}
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      disabled={disabled || !enabled}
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
  const selectors = (model || voice) && (
    <div
      className={
        controlsHost
          ? "ms-auto flex min-w-20 flex-1 items-center justify-end gap-1 [&>[data-chat-choice]:first-child]:shrink-0"
          : "flex min-w-0 basis-full gap-1 [&>[data-chat-choice]]:flex-1 [&>[data-chat-choice]>button]:w-full"
      }
    >
      {model && (
        <ChatComposerChoice {...model} disabled={disabled || model.disabled} />
      )}
      {voice && (
        <ChatComposerChoice {...voice} disabled={disabled || voice.disabled} />
      )}
    </div>
  );
  const options = open && (
    <fieldset
      ref={detail}
      id={id}
      disabled={disabled}
      aria-label="Reply playback options"
      data-chat-playback-options=""
      className={
        controlsHost
          ? "m-0 flex w-full min-w-0 flex-wrap items-center gap-1 rounded-xl border-0 bg-uikit-panel p-1 text-uikit-12 text-uikit-ink"
          : "order-2 m-0 flex w-full min-w-0 basis-full flex-wrap items-center gap-1 rounded-lg border border-uikit-faint bg-uikit-ink-5 p-1.5 text-uikit-12 text-uikit-muted [&_[data-slot=slider-range]]:bg-current [&_[data-slot=slider-thumb]]:bg-current"
      }
    >
      <div className="inline-flex items-center gap-1">
        {active && status !== "paused" ? (
          onPause && (
            <Button
              className={chatHoverItem}
              type="button"
              size="sm"
              variant="action"
              icon
              aria-label="Pause reading reply"
              onClick={onPause}
            >
              {pending ? (
                <Spinner size={13} aria-hidden="true" />
              ) : (
                <Pause size={13} aria-hidden="true" />
              )}
            </Button>
          )
        ) : (
          <Button
            className={chatHoverItem}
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
          className={chatHoverItem}
          type="button"
          size="sm"
          variant="action"
          icon
          aria-label="Stop reading reply"
          disabled={!active}
          onClick={() => {
            onStop();
            if (!controlsHost) trigger.current?.focus({ preventScroll: true });
          }}
        >
          {pending && !onPause ? (
            <Spinner size={12} aria-hidden="true" />
          ) : (
            <Square size={12} aria-hidden="true" />
          )}
        </Button>
      </div>
      {speed !== undefined && onCycleSpeed && (
        <Button
          className={chatHoverItem}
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
          className="relative inline-flex min-w-0"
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
            className={chatHoverItem}
            type="button"
            size="sm"
            variant="action"
            icon
            ref={volumeButton}
            aria-label="Adjust reply volume"
            title={`Volume ${Math.round(volume * 100)}%`}
            aria-controls={showVolume ? id + "-volume" : undefined}
            aria-expanded={showVolume}
            onClick={() => setShowVolume(!showVolume)}
          >
            {volume === 0 ? (
              <VolumeX size={14} aria-hidden="true" />
            ) : (
              <Volume2 size={14} aria-hidden="true" />
            )}
          </Button>
          {showVolume && !disabled && (
            <ChatAnchoredPopup
              id={id + "-volume"}
              anchor={volumeButton}
              placement="top-start"
              onDismiss={() => setShowVolume(false)}
              onReady={(surface) =>
                surface
                  .querySelector<HTMLElement>('[role="slider"]')
                  ?.focus({ preventScroll: true })
              }
              role="group"
              aria-label="Reply volume controls"
              className="w-[120px]"
              contentClassName="px-2.5 py-3"
            >
              <Slider
                thumbLabel="Playback volume"
                getValueText={(n) => Math.round(n * 100) + "%"}
                min={0}
                max={1}
                step={0.05}
                value={[volume]}
                onValueChange={([next]) => onVolumeChange(next)}
                disabled={disabled}
                className="w-full"
              />
            </ChatAnchoredPopup>
          )}
        </div>
      )}
      {controlsHost && selectors}
      <Button
        className={
          controlsHost && selectors ? chatHoverItem : chatHoverItem + " ms-auto"
        }
        type="button"
        variant="action"
        size="sm"
        icon
        aria-label="Close playback options"
        onClick={close}
      >
        <X size={14} aria-hidden="true" />
      </Button>
      {!controlsHost && selectors}
      {controlsHost && error && (
        <span role="status" className="basis-full text-uikit-danger">
          {error}
        </span>
      )}
      {optionsError && (
        <div role="status" className="basis-full">
          {optionsError}{" "}
          {onRetryOptions && (
            <Button
              className={chatHoverItem}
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
  );
  return (
    <ChatHoverFallback>
      <div
        data-chat-playback=""
        className="min-w-0 text-uikit-12 text-uikit-muted [[data-chat-message-footer]_&]:contents"
        onKeyDown={(event) => {
          if (event.key === "Escape" && open && !event.defaultPrevented) {
            event.stopPropagation();
            event.preventDefault();
            close();
          }
        }}
      >
        {renderTrigger ? renderTrigger(triggerButton) : triggerButton}
        {controlsHost && options
          ? createPortal(
              <ChatHoverSurface>
                <div>{options}</div>
              </ChatHoverSurface>,
              controlsHost,
            )
          : options}
        {pending && (
          <span role="status" className="sr-only">
            {status === "waiting"
              ? "Waiting for the next paragraph…"
              : "Preparing audio…"}
          </span>
        )}
        {error && (!controlsHost || !open) && (
          <span
            role="status"
            className="order-3 block basis-full text-uikit-danger"
          >
            {error}
          </span>
        )}
      </div>
    </ChatHoverFallback>
  );
}
