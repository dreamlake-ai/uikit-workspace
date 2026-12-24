import { Video } from "lucide-react";
import type { ReactNode } from "react";

export interface CameraTileProps {
  children: ReactNode;
  label: string;
  pinned: boolean;
  onPinnedChange?: (pinned: boolean) => void;
  fit?: "cover" | "contain";
}

/** Wrap a feed in a positioned tile. Keep scrubbing on the feed, outside the toggle. */
export function CameraTile({
  children,
  label,
  pinned,
  onPinnedChange,
  fit = "cover",
}: CameraTileProps) {
  return (
    <div className="wf-camera-tile" data-fit={fit}>
      {children}
      {onPinnedChange && (
        <button
          type="button"
          className="frustum-toggle"
          aria-label={label + " frustum"}
          aria-pressed={pinned}
          title={(pinned ? "Hide " : "Show ") + label + " frustum"}
          onClick={() => onPinnedChange(!pinned)}
        >
          <Video size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
