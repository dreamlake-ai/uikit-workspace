export const TOTAL_DURATION = 22;

export const formatDuration = (seconds: number): string => {
  const sign = seconds < 0 ? "-" : "";
  const absSeconds = Math.abs(seconds);
  if (absSeconds < 1) {
    if (absSeconds < 0.0005) return "0s";
    return `${sign}${Math.round(absSeconds * 1000)}ms`;
  }
  if (absSeconds < 60) return `${sign}${absSeconds.toFixed(3)}s`;

  const SECONDS_IN_MINUTE = 60;
  const SECONDS_IN_HOUR = 3600;
  const SECONDS_IN_DAY = 86400;
  const SECONDS_IN_MONTH = 2592000;
  const SECONDS_IN_YEAR = 31536000;

  if (absSeconds < SECONDS_IN_HOUR) {
    const m = Math.floor(absSeconds / SECONDS_IN_MINUTE);
    const s = absSeconds % SECONDS_IN_MINUTE;
    return `${sign}${m}m ${s.toFixed(2).padStart(5, "0")}s`;
  }
  if (absSeconds < SECONDS_IN_DAY) {
    const h = Math.floor(absSeconds / SECONDS_IN_HOUR);
    const m = Math.floor((absSeconds % SECONDS_IN_HOUR) / SECONDS_IN_MINUTE);
    const s = Math.floor(absSeconds % SECONDS_IN_MINUTE);
    return `${sign}${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  }
  if (absSeconds < SECONDS_IN_MONTH) {
    const d = Math.floor(absSeconds / SECONDS_IN_DAY);
    const h = Math.floor((absSeconds % SECONDS_IN_DAY) / SECONDS_IN_HOUR);
    const m = Math.floor((absSeconds % SECONDS_IN_HOUR) / SECONDS_IN_MINUTE);
    return `${sign}${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
  }
  if (absSeconds < SECONDS_IN_YEAR) {
    const mo = Math.floor(absSeconds / SECONDS_IN_MONTH);
    const d = Math.floor((absSeconds % SECONDS_IN_MONTH) / SECONDS_IN_DAY);
    const h = Math.floor((absSeconds % SECONDS_IN_DAY) / SECONDS_IN_HOUR);
    return `${sign}${mo}mo ${String(d).padStart(3, "0")}d ${String(h).padStart(2, "0")}h`;
  }
  const y = Math.floor(absSeconds / SECONDS_IN_YEAR);
  const mo = Math.floor((absSeconds % SECONDS_IN_YEAR) / SECONDS_IN_MONTH);
  const d = Math.floor((absSeconds % SECONDS_IN_MONTH) / SECONDS_IN_DAY);
  return `${sign}${y}y ${String(mo).padStart(2, "0")}mo ${String(d).padStart(3, "0")}d`;
};

// Color class maps — mapped onto the DreamLake 6-tone palette.
export const borderColorClasses: Record<string, string> = {
  blue: "border-uikit-tone-blue",
  green: "border-uikit-tone-green",
  orange: "border-uikit-tone-amber",
  yellow: "border-[var(--uikit-event,#ffca37)]",
  purple: "border-uikit-tone-purple",
  "gray-light": "border-uikit-faint",
  "gray-medium": "border-uikit-tone-warm-gray",
  waiting: "border-[var(--status-waiting)]",
  working: "border-uikit-accent",
  blocked: "border-[var(--status-blocked)]",
  done: "border-[var(--status-waiting)]",
  failed: "border-[var(--status-failed)]",
};

export const colorClasses: Record<string, string> = {
  blue: "bg-uikit-tone-blue",
  green: "bg-uikit-tone-green",
  orange: "bg-uikit-tone-amber",
  yellow: "bg-[var(--uikit-event,#ffca37)]",
  purple: "bg-uikit-tone-purple",
  "gray-light": "bg-uikit-ink-12",
  "gray-medium": "bg-uikit-tone-warm-gray",
  waiting: "bg-uikit-ink-12",
  // The brand colour, as on a primary button. `--status-working` is its darker shade for text.
  working: "bg-uikit-accent",
  blocked: "bg-[var(--status-blocked)]",
  done: "bg-[color-mix(in_srgb,var(--status-waiting)_14%,var(--bg))] ring-1 ring-inset ring-[var(--status-waiting)]",
  failed: "bg-[var(--status-failed)]",
};

export const leftWedgeClasses: Record<string, string> = {
  blue: "border-l-uikit-tone-blue",
  green: "border-l-uikit-tone-green",
  orange: "border-l-uikit-tone-amber",
  yellow: "border-l-[var(--uikit-event,#ffca37)]",
  purple: "border-l-uikit-tone-purple",
  "gray-light": "border-l-uikit-tone-warm-gray",
  "gray-medium": "border-l-uikit-tone-warm-gray",
  waiting: "border-l-[var(--status-waiting)]",
  working: "border-l-[var(--status-working)]",
  blocked: "border-l-[var(--status-blocked)]",
  done: "border-l-[var(--status-waiting)]",
  failed: "border-l-[var(--status-failed)]",
};

export const rightWedgeClasses: Record<string, string> = {
  blue: "border-r-uikit-tone-blue",
  green: "border-r-uikit-tone-green",
  orange: "border-r-uikit-tone-amber",
  yellow: "border-r-[var(--uikit-event,#ffca37)]",
  purple: "border-r-uikit-tone-purple",
  "gray-light": "border-r-uikit-tone-warm-gray",
  "gray-medium": "border-r-uikit-tone-warm-gray",
  waiting: "border-r-[var(--status-waiting)]",
  working: "border-r-[var(--status-working)]",
  blocked: "border-r-[var(--status-blocked)]",
  done: "border-r-[var(--status-waiting)]",
  failed: "border-r-[var(--status-failed)]",
};

/** Words on a bar. Without an entry they are white. */
export const labelClasses: Record<string, string> = {
  "gray-light": "text-uikit-ink",
  "gray-medium": "text-uikit-ink",
  waiting: "text-uikit-ink",
  working: "text-[var(--status-on)]",
  blocked: "text-[var(--status-on)]",
  done: "text-uikit-ink",
  failed: "text-[var(--status-on)]",
};
