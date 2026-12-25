import type { CSSProperties } from "react";
import "../CollectionList/CollectionMotion.css";
import "./StatusStackIcon.css";

export interface StatusStackCounts {
  passed: number;
  failed: number;
  /** Explicitly executing entries. Omitted means zero for existing callers. */
  running?: number;
  /** All other expected entries, including missing, queued, skipped or inconclusive. */
  other: number;
}

export interface StatusStackIconProps {
  counts: StatusStackCounts;
  /** Explicit inventory/report completeness; never inferred from reported successes. */
  complete: boolean;
  /**
   * The group is selected or expanded: the layers hold a wider fan than the
   * hover hint and the outcome mark fades out, since the children now show
   * their outcomes.
   */
  active?: boolean;
  size?: number;
  /** Optional context prepended to the exact accessible counts. */
  label?: string;
  /** Use when the containing control already announces the counts. */
  decorative?: boolean;
  className?: string;
}

const tones = {
  passed: "var(--tone-green, #1f8f4a)",
  failed: "var(--tone-red, #c8513b)",
  running: "var(--tone-amber, #bf8c1d)",
  other: "var(--muted, #888888)",
};

/* Layer geometry in the 24-unit viewBox. A resting stack spans about 2..22
   both ways — roughly a tenth larger than the original 18-unit footprint —
   while the rendered slot stays `size` px. The fan pivots on each layer's
   right vertex, so the stack opens toward the left like a hand of cards; the
   SVG lets it overflow its box a little, which the row's padding absorbs. */
const HALF_W = 9.9;
const HALF_H = 4.4;
const STROKE = 1.5;
/* Outermost layers' tilt about the right vertex, and the extra vertical
   separation, at --uikit-stack-fan-eased = 1. The hint (eased 0.4) opens
   ±8°; open (eased 0.64) ±12.8°. */
const FAN_TILT = 20;
const FAN_SPREAD = 1.5;
/* The whole stack also eases left as it fans, so the hint reads as opening
   toward the left rather than only pivoting. */
const FAN_SHIFT_X = 2.5;
/* Where the outcome mark sits, and how far it drifts with the fan. */
const BADGE_AT = 17;

/** Category layers, not a progress percentage. Counts and completeness belong to the caller. */
export function StatusStackIcon({
  counts,
  complete,
  size = 18,
  active = false,
  label,
  decorative = false,
  className,
}: StatusStackIconProps) {
  const running = counts.running === undefined ? 0 : counts.running;
  const distribution = { ...counts, running };
  const values = [counts.passed, counts.failed, running, counts.other];
  const total = values.reduce((sum, value) => sum + value, 0);
  const valid =
    values.every((value) => Number.isSafeInteger(value) && value >= 0) &&
    Number.isSafeInteger(total);
  const allPassed =
    valid && complete === true && total > 0 && counts.passed === total;
  const outcome = !valid
    ? null
    : counts.failed > 0
      ? "failed"
      : running > 0
        ? "running"
        : allPassed
          ? "passed"
          : null;
  const present = (["other", "failed", "running", "passed"] as const).filter(
    (key) => valid && distribution[key] > 0,
  );
  // A single category uses the familiar three-layer stack. Mixed categories each
  // receive one layer; repetition never pretends to be a quantitative proportion.
  const layers =
    present.length > 1
      ? present
      : Array.from({ length: 3 }, () => present[0] ?? "other");
  const spacing = layers.length === 4 ? 4 : 5.5;
  const summary = valid
    ? `${counts.passed} passed, ${counts.failed} failed, ${running} running, ${counts.other} other; ${complete === true ? "complete" : "incomplete"}`
    : "Status unavailable";
  const fan = "var(--uikit-stack-fan-eased, 0)";
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      focusable="false"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={
        decorative ? undefined : `${label ? label + ": " : ""}${summary}`
      }
      className={["uikit-stack-motion", className].filter(Boolean).join(" ")}
      data-open={active}
      data-status-stack=""
      data-all-passed={allPassed || undefined}
      data-complete={complete === true}
      style={{ flexShrink: 0, verticalAlign: "middle" }}
    >
      {layers.map((status, index) => {
        // Paint rear layers first, with less color toward the bottom. Opaque
        // surfaces keep overlapping layers and selected-row fills from bleeding through.
        const depth = index / (layers.length - 1);
        const center = 12 + ((layers.length - 1) / 2 - index) * spacing;
        const pastel = `color-mix(in srgb, ${tones[status]} ${8 + depth * 12}%, var(--bg, #fff))`;
        const outline = `color-mix(in srgb, ${tones[status]} ${20 + depth * 18}%, var(--bg, #fff))`;
        // Every layer moves with the fan: each tilts about its right vertex so
        // the left ends spread apart, the top rising and the bottom dropping,
        // with a little extra vertical separation so the layers stay distinct.
        const tilt = `${fan} * ${((depth - 0.5) * 2 * FAN_TILT).toFixed(3)}deg`;
        const spreadY = `${fan} * ${((0.5 - depth) * FAN_SPREAD).toFixed(3)}px`;
        return (
          <path
            key={index}
            data-status-layer={status}
            data-stack-layer=""
            style={
              {
                transformOrigin: `${12 + HALF_W}px ${center}px`,
                transform: `translate(calc(${fan} * ${-FAN_SHIFT_X}px), calc(${spreadY})) rotate(calc(${tilt}))`,
              } as CSSProperties
            }
            d={`M${12 - HALF_W} ${center} 12 ${center - HALF_H} ${12 + HALF_W} ${center} 12 ${center + HALF_H}Z`}
            fill={pastel}
            stroke={outline}
            strokeWidth={STROKE}
            strokeLinejoin="round"
          />
        );
      })}
      {outcome && (
        <g
          data-status-badge={outcome}
          data-status-check={outcome === "passed" ? "" : undefined}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={
            {
              // Drawn about its own origin and parked at the lower right; it
              // drifts a touch with the fan and fades while the group is open.
              transformOrigin: "0 0",
              transform: `translate(calc(${BADGE_AT}px + ${fan} * -1px), calc(${BADGE_AT}px + ${fan} * .6px))`,
            } as CSSProperties
          }
        >
          {outcome === "running" ? (
            <>
              <circle r={4.5} stroke="var(--bg, #fff)" strokeWidth={4} />
              <circle
                r={4.5}
                stroke={tones.running}
                strokeWidth={2.4}
                strokeDasharray="21 8"
                transform="rotate(-90)"
              />
            </>
          ) : (
            <>
              <path
                d={
                  outcome === "passed"
                    ? "m-5 0 4 4 6-8"
                    : "m-4.5-4.5 9 9m0-9-9 9"
                }
                stroke="var(--bg, #fff)"
                strokeWidth={4.5}
              />
              <path
                d={
                  outcome === "passed"
                    ? "m-5 0 4 4 6-8"
                    : "m-4.5-4.5 9 9m0-9-9 9"
                }
                stroke={outcome === "passed" ? "#23aaff" : tones.failed}
                strokeWidth={2.4}
              />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
