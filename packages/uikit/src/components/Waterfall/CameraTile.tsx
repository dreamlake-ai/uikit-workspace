import { Video } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

export interface CameraTileProps {
  children: ReactNode;
  label: string;
  pinned: boolean;
  onPinnedChange?: (pinned: boolean) => void;
  /** Show the optical ray during preview and for as long as the frustum is pinned. */
  onRayVisibleChange?: (visible: boolean) => void;
  fit?: "cover" | "contain";
}

/** Wrap a feed in a positioned tile. Keep scrubbing on the feed, outside the toggle. */
export function CameraTile({
  children,
  label,
  pinned,
  onPinnedChange,
  onRayVisibleChange,
  fit = "cover",
}: CameraTileProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // A replay can supply a new callback every frame. Only signal visibility changes.
  const notify = useRef(onRayVisibleChange);
  const rayVisible = !!onRayVisibleChange && (pinned || hovered || focused);
  useEffect(() => {
    notify.current = onRayVisibleChange;
  }, [onRayVisibleChange]);
  useEffect(() => {
    if (!rayVisible) return;
    notify.current?.(true);
    return () => notify.current?.(false);
  }, [rayVisible]);

  return (
    <div
      className="wf-camera-tile"
      data-fit={fit}
      onPointerEnter={(event) => {
        if (onRayVisibleChange && event.pointerType !== "touch") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onPointerCancel={() => setHovered(false)}
      onFocus={(event) => {
        if (onRayVisibleChange) setFocused(event.target.matches(":focus-visible"));
      }}
      onBlur={() => setFocused(false)}
    >
      {children}
      {onPinnedChange && (
        <button
          type="button"
          className="frustum-toggle"
          aria-label={label + " frustum"}
          aria-pressed={pinned}
          title={(pinned ? "Unpin " : "Pin ") + label + " frustum and ray"}
          onClick={() => onPinnedChange(!pinned)}
        >
          <Video size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
