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
   * The group is selected or expanded. A terminal outcome (failure, or the
   * completion check) settles into a full-size centered mark; running and
   * undecided groups hold the full fan instead.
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
   while the rendered slot stays `size` px. Layer paths stay inside the box
   in every state; only the 1.5-unit stroke may reach past the top or bottom
   edge, by at most half its width, when a running stack holds the full fan. */
const HALF_W = 9.9;
const HALF_H = 4.4;
/* Horizontal shift of the whole stack, and the outermost layers' tilt, at
   full fan. Both scale with --uikit-stack-fan (0 rest, 0.4 hint, 1 open). */
const FAN_SHIFT_X = 0.9;
const FAN_TILT = 4;
/* Vertical room a tilted layer needs beyond its own half height. */
const TILT_RISE = HALF_W * Math.sin((FAN_TILT * Math.PI) / 180);
const MAX_SPREAD = 2.8;
const STROKE = 1.5;
/* Where the outcome mark sits at rest, and how far it travels when settled. */
const BADGE_AT = 17;
const BADGE_SETTLED_SCALE = 1.6;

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
  // Only a decided outcome settles; a running or undecided group keeps its
  // fanned stack so the row still reads as a group in progress.
  const settled =
    active === true && (outcome === "passed" || outcome === "failed");
  const spacing = layers.length === 4 ? 4 : 5.5;
  const outerCenter = 12 + ((layers.length - 1) / 2) * spacing;
  // Spread the outer layers as far as the viewBox allows once tilted, so the
  // open fan never leaves the icon slot for any category count.
  const spread = Math.min(
    MAX_SPREAD,
    2 * (24 - HALF_H - TILT_RISE - outerCenter),
  );
  const summary = valid
    ? `${counts.passed} passed, ${counts.failed} failed, ${running} running, ${counts.other} other; ${complete === true ? "complete" : "incomplete"}`
    : "Status unavailable";
  const fan = "var(--uikit-stack-fan, 0)";
  const settle = "var(--uikit-stack-settle, 0)";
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
      data-settled={settled || undefined}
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
        // Every layer moves with the fan: the whole stack eases left, the
        // top rises and the bottom drops, and each tilts about its own center
        // so the fan opens above, below and to the left. Settling pulls the
        // layers into the middle and shrinks them under the growing mark.
        const fanX = `${fan} * ${-FAN_SHIFT_X}px`;
        const fanY = `${fan} * ${((0.5 - depth) * spread).toFixed(3)}px`;
        const settleY = `${settle} * ${(12 - center).toFixed(3)}px`;
        const tilt = `${fan} * ${((depth - 0.5) * 2 * FAN_TILT).toFixed(3)}deg`;
        return (
          <path
            key={index}
            data-status-layer={status}
            data-stack-layer=""
            style={
              {
                transformOrigin: `12px ${center}px`,
                transform: `translate(calc(${fanX}), calc(${fanY} + ${settleY})) rotate(calc(${tilt})) scale(calc(1 - ${settle} * .35))`,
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
              // Drawn about its own origin so one transform both parks the
              // mark at the lower right (drifting with the fan) and, when
              // settled, carries it to the center at full size.
              transformOrigin: "0 0",
              transform: `translate(calc(${BADGE_AT}px + ${fan} * ${-FAN_SHIFT_X}px + ${settle} * ${12 - BADGE_AT}px), calc(${BADGE_AT}px + ${fan} * .3px + ${settle} * ${12 - BADGE_AT}px)) scale(calc(1 + ${settle} * ${BADGE_SETTLED_SCALE - 1}))`,
            } as CSSProperties
          }
        >
          {outcome === "running" ? (
            <>
              <circle
                data-status-halo=""
                r={4.5}
                stroke="var(--bg, #fff)"
                strokeWidth={4}
              />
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
                data-status-halo=""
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
