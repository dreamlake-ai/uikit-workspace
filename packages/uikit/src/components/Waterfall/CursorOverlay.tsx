import { Magnet } from "lucide-react";
import { type HTMLProps } from "react";

import { cn } from "../../lib/utils";

export interface TimelineCursorProps extends HTMLProps<HTMLDivElement> {
  /** Position as percentage (0-100) */
  left?: number;
  /** Label text to display */
  label?: string;
  /** Cursor color */
  color?: string;
  /** Whether to show the readout tooltip */
  showReadout?: boolean;
  readoutWidth?: number;
  /** Identify the current time when the readout is also the player clock. */
  currentTimeLabel?: boolean;
  /** Whether to show magnet icon (only when showReadout is true) */
  showMagnet?: boolean;
  /** Readout variant - 'active' for interactive cursors, 'static' for fixed markers */
  variant?: "active" | "static";
  /** Additional CSS classes */
  className?: string;
  /** Z-index override */
  zIndex?: number;
}

/**
 * Simple timeline cursor — a vertical line with an optional time readout.
 */
export function CursorOverlay({
  left = 0,
  label,
  color,
  showReadout = false,
  readoutWidth,
  currentTimeLabel,
  showMagnet = false,
  variant = "active",
  zIndex = 20,
  className,
  style,
  ...lineProps
}: TimelineCursorProps) {
  const leftValue = `${left}%`;

  // Default colors based on variant
  const lineColor =
    color || (variant === "active" ? "var(--tone-red)" : "var(--uikit-muted)");

  return (
    <>
      {/* Cursor Line */}
      <div
        {...lineProps}
        className={cn(
          "pointer-events-none absolute top-0 z-75 h-full w-px",
          className,
        )}
        style={{
          left: leftValue,
          backgroundColor: lineColor,
          ...style,
          zIndex,
        }}
      />

      {/* Readout Tooltip */}
      {showReadout && (
        <div
          className={cn(
            "absolute top-1",
            "flex items-center justify-center",
            variant === "active"
              ? "pointer-events-none"
              : "pointer-events-auto",
            "px-2 py-0.5",
            "text-uikit-11 z-80",
            "border-uikit-faint/50",
            variant === "active" && [
              "bg-uikit-panel rounded-uikit-badge border",
              "shadow-uikit-soft",
            ],
            variant === "static" && [
              "bg-uikit-ink-5 backdrop-blur-sm",
              "rounded-uikit-badge",
              "text-uikit-muted",
            ],
          )}
          data-slot="waterfall-readout"
          style={{
            left:
              readoutWidth == null
                ? leftValue
                : `clamp(min(50%, ${readoutWidth / 2}px), ${leftValue}, max(50%, 100% - ${readoutWidth / 2}px))`,
            transform: "translateX(-50%)",
            width: readoutWidth,
            maxWidth: "100%",
            whiteSpace: "nowrap",
            overflow: "hidden",
            minWidth: readoutWidth == null ? "11ch" : undefined,
            zIndex,
          }}
        >
          {showMagnet && (
            <Magnet className="text-uikit-muted mr-1.5 size-3 transition-opacity" />
          )}
          <span
            data-transport-time={currentTimeLabel ? "current" : undefined}
            className="font-uikit-mono tabular-nums"
          >
            {label}
          </span>
        </div>
      )}
    </>
  );
}
