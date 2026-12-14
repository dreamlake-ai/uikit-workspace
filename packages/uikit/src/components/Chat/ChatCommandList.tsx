import { ChatHoverSurface } from "./ChatHoverSurface";
import { useLayoutEffect, useRef, type ReactNode } from "react";

import { cn } from "../../lib/utils";
import { chatItemStyle } from "./chatItemStyles";

export type ChatCommandOption = {
  key: string;
  label: string;
  /** Quiet metadata: a path, a handle or an updated time. */
  detail?: string;
  /** The label is a command or a handle: mono (an accent, never body text). */
  mono?: boolean;
  /** The row's type mark: a 14px icon, or a person's initials. */
  icon?: ReactNode;
  /** The metadata is a handle or a count: mono. */
  metaMono?: boolean;
  /** It can't open now (an offline machine): quiet ink; Enter says why. */
  muted?: boolean;
  /** What Enter does to this row, when not the list's (`use` for a subcommand). */
  hint?: string;
  /** A second key and what it does (`⌘↵ Compute`), after the Enter hint;
   *  left out on narrow screens, where there is no keyboard to press it. */
  altHint?: string;
};

/** The typed text, emphasized where the label begins with it (else where it
 *  first appears); the rest of the label stays quiet. */
function Emphasis({ text, match }: { text: string; match?: string }) {
  const q = match?.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (!q || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="agent-row-match bg-transparent font-semibold text-uikit-ink">
        {text.slice(at, at + q.length)}
      </mark>
      {text.slice(at + q.length)}
    </>
  );
}

export function ChatCommandList({
  label,
  rows,
  selected,
  onPick,
  empty,
  match,
  hint = "open",
  dim,
  id,
}: {
  label: string;
  rows: readonly ChatCommandOption[];
  selected: number;
  /** `newTab`: ⌘/Ctrl-click or a middle click. */
  onPick: (index: number, newTab: boolean) => void;
  empty?: ReactNode;
  /** The typed query, emphasized in each label. */
  match?: string;
  /** What Enter does to the selected row. */
  hint?: string;
  /** The active row's results are stale (a newer query is pending): it dims. */
  id?: string;
  dim?: boolean;
}) {
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>(
      '[aria-selected="true"]',
    );
    if (!row) return;
    // Scroll only the nearest bounded results area. The host owns the outer page.
    let owner = row.parentElement;
    while (
      owner &&
      owner !== document.body &&
      owner !== document.documentElement
    ) {
      if (
        owner.scrollHeight > owner.clientHeight &&
        /auto|scroll/.test(getComputedStyle(owner).overflowY)
      ) {
        const bounds = owner.getBoundingClientRect();
        const option = row.getBoundingClientRect();
        if (option.top < bounds.top) owner.scrollTop -= bounds.top - option.top;
        else if (option.bottom > bounds.bottom)
          owner.scrollTop += option.bottom - bounds.bottom;
        return;
      }
      owner = owner.parentElement;
    }
  }, [selected, rows.length]);
  return (
    <ChatHoverSurface>
      <div
        id={id}
        ref={list}
        role="listbox"
        aria-label={label}
        className="agent-pick-list min-w-0 text-uikit-13 text-uikit-ink"
      >
        {rows.length === 0 && empty && (
          <p className="agent-pick-empty px-2 py-1 text-uikit-muted">{empty}</p>
        )}
        {rows.map((row, index) => (
          <div
            key={row.key}
            id={id ? `${id}-${index}` : undefined}
            role="option"
            aria-selected={index === selected}
            data-stale={(dim && index === selected) || undefined}
            data-muted={row.muted || undefined}
            aria-disabled={row.muted || undefined}
            data-agent-row
            // Keep focus (and the caret) in the input.
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => onPick(index, event.metaKey || event.ctrlKey)}
            onAuxClick={(event) => {
              if (event.button === 1) onPick(index, true);
            }}
            className={cn(
              chatItemStyle,
              "agent-row group relative grid min-h-8 cursor-pointer grid-cols-[16px_minmax(0,max-content)_minmax(0,1fr)] items-center gap-2.5 rounded-lg px-2 aria-selected:bg-uikit-ink-8 data-[stale]:opacity-50 pointer-coarse:min-h-9",
            )}
          >
            <span
              className={cn(
                "agent-row-icon inline-flex justify-center text-uikit-muted",
                index === selected && !row.muted && "text-uikit-ink",
                row.muted && "opacity-70",
              )}
              aria-hidden="true"
            >
              {row.icon}
            </span>
            <span
              className={cn(
                "agent-row-label truncate",
                row.mono && "agent-row-mono font-mono",
                row.muted && "text-uikit-muted opacity-70",
              )}
            >
              <Emphasis text={row.label} match={match} />
            </span>
            {row.detail && (
              <span
                className={`agent-row-meta truncate text-right text-uikit-11 tabular-nums text-uikit-muted${row.metaMono ? " agent-row-mono font-mono" : ""}`}
              >
                {row.detail}
              </span>
            )}
            <kbd
              className="agent-row-hint pointer-events-none invisible absolute end-2 top-1/2 -translate-y-1/2 whitespace-nowrap ps-4 font-mono text-uikit-11 text-uikit-muted group-aria-selected:visible pointer-coarse:hidden"
              aria-hidden="true"
              style={{
                background:
                  "linear-gradient(to right, transparent, color-mix(in srgb, var(--ink) 8%, var(--cmdk-surface, var(--bg))) 12px)",
              }}
            >
              ↵ {row.hint ?? hint}
              {row.altHint && (
                <span className="agent-row-hint-alt max-sm:hidden">
                  {" "}
                  · {row.altHint}
                </span>
              )}
            </kbd>
          </div>
        ))}
      </div>
    </ChatHoverSurface>
  );
}
