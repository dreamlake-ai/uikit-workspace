import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import { adjacentStep } from "../../lib/adjacentStep";
import { cn } from "../../lib/utils";

export interface SliderProps extends Omit<
  ComponentProps<"div">,
  "defaultValue" | "onChange"
> {
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Allow fractional pointer positions while arrow keys still use step. */
  continuous?: boolean;
  disabled?: boolean;
  /** Draw step tick markers along the track. */
  showStep?: boolean;
  /** Accessible name for the thumb(s) — the element that carries
   *  `role="slider"`, so this is what a screen reader announces. */
  thumbLabel?: string;
  /** Reads a value aloud (`aria-valuetext`), e.g. a time "1:05". */
  getValueText?: (value: number) => string;
}

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max);
}

function roundToStep(v: number, min: number, step: number) {
  if (!step) return v;
  const snapped = Math.round((v - min) / step) * step + min;
  // Avoid floating point dust (e.g. 0.30000000000000004).
  return Number(snapped.toPrecision(10));
}

/**
 * Horizontal range slider with single or multiple thumbs. Pointer drag +
 * arrow-key stepping, optional tick markers.
 *
 * Drop-in for the legacy `@vuer-ai/vuer-uikit` Slider (which wrapped
 * `@radix-ui/react-slider`). Reimplemented dependency-free and restyled to
 * DreamLake accent/faint tokens.
 */
export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  {
    className,
    value,
    defaultValue,
    onValueChange,
    min = 0,
    max = 100,
    step = 1,
    continuous = false,
    disabled = false,
    showStep = false,
    thumbLabel,
    getValueText,
    ...props
  },
  ref,
) {
  const trackRef = useRef<HTMLDivElement>(null);
  const activeThumb = useRef<{ index: number; pointer: number } | null>(null);
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState<number[]>(defaultValue ?? [min]);
  const values = isControlled ? value! : internal;

  const range = max - min || 1;
  const percent = (v: number) => ((clamp(v, min, max) - min) / range) * 100;

  const commit = useCallback(
    (next: number[]) => {
      if (!isControlled) setInternal(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const setThumb = useCallback(
    (index: number, raw: number, snap = true) => {
      // A duration can end between ticks. The final pixel and End should
      // always reach the exact maximum, even if rounding would lose it.
      const snapped =
        raw >= max
          ? max
          : clamp(snap ? roundToStep(raw, min, step) : raw, min, max);
      if (values[index] === snapped) return;
      const next = values.slice();
      next[index] = snapped;
      // Keep thumbs ordered so multi-thumb ranges don't cross.
      next.sort((a, b) => a - b);
      commit(next);
    },
    [values, min, max, step, commit],
  );

  const valueFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return min;
      const rect = track.getBoundingClientRect();
      const ratio = clamp((clientX - rect.left) / (rect.width || 1), 0, 1);
      return ratio === 1 ? max : min + ratio * range;
    },
    [min, max, range],
  );

  const nearestThumb = useCallback(
    (raw: number) => {
      let best = 0;
      let bestDist = Infinity;
      values.forEach((v, i) => {
        const d = Math.abs(v - raw);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best;
    },
    [values],
  );

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || activeThumb.current || e.button !== 0) return;
    e.preventDefault();
    const raw = valueFromClientX(e.clientX);
    const index = nearestThumb(raw);
    activeThumb.current = { index, pointer: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget
      .querySelectorAll<HTMLElement>('[data-slot="slider-thumb"]')
      [index]?.focus({ preventScroll: true });
    setThumb(index, raw, !continuous);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = activeThumb.current;
    if (disabled || !drag || drag.pointer !== e.pointerId) return;
    setThumb(drag.index, valueFromClientX(e.clientX), !continuous);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeThumb.current?.pointer !== e.pointerId) return;
    activeThumb.current = null;
    // The browser releases capture after pointerup and pointercancel.
  };

  const onKeyDown = (index: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey)
      return;
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setThumb(index, e.key === "Home" ? min : max);
      return;
    }
    const delta =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? step
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -step
          : 0;
    if (delta === 0) return;
    e.preventDefault();
    setThumb(
      index,
      adjacentStep(values[index], delta > 0 ? 1 : -1, step, min, max),
      false,
    );
  };

  const ticks = useMemo(() => {
    if (!showStep || !step) return [];
    const count = Math.ceil(range / step);
    return Array.from({ length: count + 1 }, (_, i) =>
      Math.min(max, min + i * step),
    );
  }, [showStep, step, range, min, max]);

  const lo = percent(Math.min(...values));
  const hi = percent(Math.max(...values));

  return (
    <div
      ref={ref}
      data-slot="slider"
      data-disabled={disabled || undefined}
      className={cn(
        "relative flex w-full touch-none select-none items-center",
        className,
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      {...props}
    >
      <div
        ref={trackRef}
        data-slot="slider-track"
        className="relative h-0.5 w-full grow overflow-visible rounded-full bg-uikit-faint"
      >
        <div
          data-slot="slider-range"
          className={cn(
            "absolute h-full rounded-full",
            disabled ? "bg-uikit-ink-12" : "bg-uikit-accent",
          )}
          style={{
            left: `${values.length > 1 ? lo : 0}%`,
            right: `${100 - hi}%`,
          }}
        />
        {ticks.map((t, i) => (
          <span
            key={i}
            data-slot="slider-step"
            className={cn(
              "absolute top-1/2 block h-[5px] w-px -translate-x-1/2 -translate-y-1/2 rounded-[1px]",
              t < Math.min(...values) || t > Math.max(...values)
                ? "bg-uikit-ink-12"
                : "bg-uikit-accent",
            )}
            style={{ left: `${percent(t)}%` }}
          />
        ))}
      </div>

      {values.map((v, i) => (
        <div
          key={i}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={v}
          aria-valuetext={getValueText?.(v)}
          aria-label={thumbLabel}
          aria-disabled={disabled || undefined}
          data-slot="slider-thumb"
          onKeyDown={onKeyDown(i)}
          className={cn(
            // The upright rounded bar of the playback handles (MediaScrubber's
            // is 8 by 18px with 3px corners). Override the size on the slider
            // or any ancestor with the two CSS variables.
            //
            // In a slider with a height of its own (100% here) below 18px, the
            // bar shrinks with it, down to 14px. A slider without a height is
            // only as tall as its 2px track, which says nothing about the
            // room around it: the `min(...)` term keeps the full 18px there.
            "absolute w-[var(--uikit-slider-handle-width,8px)] h-[var(--uikit-slider-handle-height,max(clamp(14px,100%,18px),min(18px,(8px_-_100%)*999)))] -translate-x-1/2 shrink-0 rounded-[3px] outline-none",
            // An invisible 16px wide area around the bar takes the pointer. A
            // taller slider (`h-7`) already catches it over its full height
            // through the root.
            "before:absolute before:left-1/2 before:top-1/2 before:h-full before:min-h-4 before:w-4 before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']",
            // No halo on hover: a translucent ring would double the footprint
            // the moment the pointer arrives. A small scale says the same
            // thing without adding a shape.
            //
            // focus-visible keeps a ring, because a keyboard user gets no
            // cursor and no hover. It follows the bar's rounded corners.
            "transition-[scale,box-shadow] hover:cursor-ew-resize hover:scale-125 focus-visible:ring-2",
            disabled
              ? "pointer-events-none bg-uikit-ink-12"
              : "bg-uikit-accent ring-uikit-ink/40",
          )}
          style={{ left: `${percent(v)}%` }}
        />
      ))}
    </div>
  );
});
