import type { HTMLAttributes } from "react";
import "./LogViewer.css";

export interface LogViewerRow {
  id?: string | number;
  /** Source text. Parsing ANSI/provider markers belongs to the caller. */
  text: string;
  /** Recorded number, not an inferred global source offset. */
  lineNumber?: number;
  timestamp?: string;
  tone?: "default" | "muted" | "info" | "success" | "warning" | "error";
}
export interface LogViewerProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  rows: readonly LogViewerRow[];
  mode?: "preview" | "full";
  /** Maximum rows in preview; the caller chooses the source range/tail. */
  previewLines?: number;
  /** Show supplied lineNumber values; absent values stay blank. */
  lineNumbers?: boolean;
}

/** Shorten leading bracket flags only; the full reader always uses source text. */
export function abbreviateLogPrefix(text: string): string {
  const prefix = /^(\s*(?:\[[^\]\r\n]*\]\s*)+)/.exec(text)?.[0];
  if (!prefix) return text;
  return (
    prefix.replace(/\[([^\]]*)\]/g, (flag, value: string) => {
      const chars = Array.from(value);
      return chars.length > 28
        ? `[${chars.slice(0, 13).join("")}…${chars.slice(-12).join("")}]`
        : flag;
    }) + text.slice(prefix.length)
  );
}

function markedText(text: string) {
  return text.split(/([✓✔])/u).map((part, index) =>
    part === "✓" || part === "✔" ? (
      <span key={index} className="uikit-log-check">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Passive, selectable rows. Neither mode creates a scroll container or live region. */
export function LogViewer({
  rows,
  mode = "preview",
  previewLines = 12,
  lineNumbers = false,
  className = "",
  ...props
}: LogViewerProps) {
  const limit = Number.isFinite(previewLines)
    ? Math.max(0, Math.floor(previewLines))
    : 12;
  const visible = mode === "preview" ? rows.slice(0, limit) : rows;
  const timestamps = visible.some((row) => row.timestamp !== undefined);
  return (
    <div
      {...props}
      className={`uikit-log-viewer ${className}`}
      data-mode={mode}
      data-line-numbers={lineNumbers || undefined}
      data-timestamps={timestamps || undefined}
    >
      {visible.map((row, index) => {
        const text =
          mode === "preview" ? abbreviateLogPrefix(row.text) : row.text;
        return (
          <div
            key={row.id ?? index}
            className="uikit-log-row"
            data-tone={row.tone ?? "default"}
          >
            {lineNumbers && (
              <span
                className="uikit-log-number"
                aria-label={
                  row.lineNumber === undefined
                    ? undefined
                    : `Line ${row.lineNumber}`
                }
              >
                {row.lineNumber}
              </span>
            )}
            {timestamps && (
              <span className="uikit-log-timestamp" title={row.timestamp}>
                {row.timestamp}
              </span>
            )}
            <span
              className="uikit-log-text"
              title={mode === "preview" ? row.text : undefined}
              aria-label={text === row.text ? undefined : row.text}
            >
              {markedText(text)}
              {"\n"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
