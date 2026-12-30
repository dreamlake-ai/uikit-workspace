import { memo } from "react";
export interface TimelineTickProps {
  /** Time value for this tick */
  time: number;
  /** Label to display */
  label: string;
  /** Function to convert time to percentage */
  timeToPercent: (time: number) => number;
  /** Z-index for layering */
  zIndex?: number;
}

/**
 * Timeline tick mark with label. Shows time divisions on the timeline ruler.
 */
export const Tick = memo(function Tick({
  time,
  label,
  timeToPercent,
  zIndex = 10,
}: TimelineTickProps) {
  const naturalCenterPercent = timeToPercent(time);

  if (naturalCenterPercent < -20 || naturalCenterPercent > 120) {
    return null;
  }

  // Clamp just the text. At the edges the tick stays at the exact time.
  const half = label.length * 3.5 + 4;

  return (
    <>
      {/* Tick line */}
      <div
        data-slot="waterfall-tick"
        className="bg-uikit-faint absolute top-0 h-full w-px"
        style={{ left: `${naturalCenterPercent}%` }}
      />
      {/* Label */}
      {label && (
        <div
          data-slot="waterfall-tick-label"
          className="bg-uikit-panel text-uikit-muted rounded-uikit-badge text-uikit-11 pointer-events-none absolute top-1/2 px-1 backdrop-blur-sm"
          style={{
            left: `clamp(${half}px, ${naturalCenterPercent}%, 100% - ${half}px)`,
            transform: "translate(-50%, -50%)",
            zIndex,
          }}
        >
          {label}
        </div>
      )}
    </>
  );
});
