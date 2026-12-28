import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

import { usePointerDrag } from "../../lib/usePointerDrag";

export type ZoomControlProps = {
  /** A ratio relative to the initial view. 1 means 1:1. */
  zoom: number;
  minZoom: number;
  maxZoom: number;
  onZoom: (zoom: number) => void;
  stepFactor?: number;
  buttons?: "signs" | "chevrons";
  className?: string;
};

export function ZoomControl({
  zoom,
  minZoom,
  maxZoom,
  onZoom,
  stepFactor = 1.22,
  buttons = "signs",
  className,
}: ZoomControlProps) {
  const drag = useRef({ x: 0, zoom: 1 });
  const [dragging, setDragging] = useState(false);
  const clamp = (z: number) => Math.max(minZoom, Math.min(maxZoom, z));
  const value = clamp(zoom);
  const change = (z: number) => onZoom(clamp(z));
  const Out = buttons === "signs" ? Minus : ChevronLeft;
  const In = buttons === "signs" ? Plus : ChevronRight;
  const { isDragging: _active, ...gesture } = usePointerDrag<HTMLSpanElement>({
    onStart(e) {
      e.currentTarget.focus({ preventScroll: true });
      drag.current = { x: e.clientX, zoom: value };
      setDragging(true);
    },
    onDrag(e) {
      e.stopPropagation();
      const start = drag.current;
      const raw = start.zoom * Math.exp((e.clientX - start.x) * 0.008);
      const next = clamp(raw);
      // Reverse immediately when the pointer changes direction at a limit.
      if (raw !== next) drag.current = { x: e.clientX, zoom: next };
      if (next !== value) onZoom(next);
    },
    onEnd: () => setDragging(false),
    onCancel: () => setDragging(false),
  });
  function keys(e: KeyboardEvent<HTMLSpanElement>) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const step = e.shiftKey ? 1.01 : stepFactor;
    let next: number;
    switch (e.key) {
      case "-":
      case "_":
      case "ArrowLeft":
      case "ArrowDown":
        next = value / step;
        break;
      case "+":
      case "=":
      case "ArrowRight":
      case "ArrowUp":
        next = value * step;
        break;
      case "Home":
        next = minZoom;
        break;
      case "End":
        if (!Number.isFinite(maxZoom)) return;
        next = maxZoom;
        break;
      case "0":
        next = 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
    change(next);
  }
  return (
    <div
      className={className}
      data-toolbar-zoom={buttons}
      onWheel={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        title="Zoom out"
        aria-label="Zoom out"
        onClick={() => change(value / stepFactor)}
        disabled={value <= minZoom}
      >
        <Out size={buttons === "chevrons" ? 16 : 14} aria-hidden />
      </button>
      <span
        role="slider"
        tabIndex={0}
        aria-label="Zoom"
        aria-orientation="horizontal"
        aria-valuemin={minZoom}
        aria-valuemax={Number.isFinite(maxZoom) ? maxZoom : undefined}
        aria-valuenow={value}
        aria-valuetext={Math.round(value * 100) + " percent"}
        data-dragging={dragging || undefined}
        title="Drag left or right to zoom. Double-click to return to 1×."
        onDoubleClick={() => change(1)}
        onKeyDownCapture={keys}
        {...gesture}
      >
        <span>{value.toFixed(2)}</span>
        <span aria-hidden>×</span>
      </span>
      <button
        type="button"
        title="Zoom in"
        aria-label="Zoom in"
        onClick={() => change(value * stepFactor)}
        disabled={value >= maxZoom}
      >
        <In size={buttons === "chevrons" ? 16 : 14} aria-hidden />
      </button>
    </div>
  );
}
