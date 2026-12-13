import type { KeyboardEvent } from "react";

/** Arrow keys wrap within the enabled rows. Tab keeps its native behavior. */
export function moveChatListFocus(
  event: KeyboardEvent<HTMLElement>,
  selector: string,
) {
  if (
    event.defaultPrevented ||
    !["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)
  )
    return;
  const rows = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>(
      selector + ":not(:disabled)",
    ),
  );
  const current = rows.indexOf(event.target as HTMLButtonElement);
  if (current < 0) return;
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? rows.length - 1
        : (current + (event.key === "ArrowDown" ? 1 : -1) + rows.length) %
          rows.length;
  event.preventDefault();
  event.stopPropagation();
  rows[next].focus();
}
