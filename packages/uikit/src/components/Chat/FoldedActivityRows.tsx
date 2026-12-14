import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ActivityRow, staysVisible } from "./ActivityRow";
import type { ChatActivityItem } from "./types";

/** If the removed row is above the reading viewport, compensate for the
 * removed height before paint. A reader in an overflow-anchor:none transcript
 * should keep their place there as well. */
function collapseAboveReader(row: HTMLDivElement): boolean {
  let viewport: HTMLElement | null = row.parentElement;
  while (
    viewport &&
    !(
      viewport.scrollHeight > viewport.clientHeight &&
      /auto|scroll/.test(getComputedStyle(viewport).overflowY)
    )
  )
    viewport = viewport.parentElement;
  const scroller = viewport ?? row.ownerDocument.scrollingElement;
  if (!scroller || scroller.scrollTop <= 0) return false;
  const rect = row.getBoundingClientRect();
  if (
    !rect.height ||
    rect.bottom > (viewport?.getBoundingClientRect().top ?? 0)
  )
    return false;
  const nextTop = scroller.scrollTop - rect.height;
  row.style.display = "none";
  scroller.scrollTop = nextTop;
  return true;
}

function FoldedRow({
  item,
  leaving,
  onFinish,
  onFocus,
  onBlur,
  children,
}: {
  item: ChatActivityItem;
  leaving: boolean;
  onFinish: (id: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  children: ReactNode;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = wrapper.current;
    if (!row || !leaving) return;
    const animation = row
      .getAnimations?.()
      .find(
        (a) =>
          "animationName" in a && a.animationName === "uikit-chat-complete",
      );
    if (collapseAboveReader(row) || !animation) {
      onFinish(item.id);
      return;
    }
    let current = true;
    const finish = () => {
      if (current) onFinish(item.id);
    };
    // Switching to reduced motion cancels the CSS animation.
    animation.finished.then(finish, finish);
    return () => {
      current = false;
    };
  }, [item.id, leaving, onFinish]);
  return (
    <div
      ref={wrapper}
      data-chat-folded-row={leaving ? "completing" : ""}
      inert={leaving || undefined}
      aria-hidden={leaving || undefined}
      onFocusCapture={onFocus}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onBlur();
      }}
    >
      <div className="min-h-0 min-w-0">
        {leaving ? <ActivityRow item={item} /> : children}
      </div>
    </div>
  );
}

export function FoldedActivityRows({
  items,
  expandedIds,
  children,
}: {
  items: readonly ChatActivityItem[];
  expandedIds?: ReadonlySet<string>;
  children: (item: ChatActivityItem) => ReactNode;
}) {
  const [focused, setFocused] = useState<string>();
  // Remember only IDs that actually ran in this mounted, folded group. A
  // history page that arrives with completed calls has nothing to animate.
  const [recent, setRecent] = useState<Set<string>>(() => new Set());
  const next = new Set(
    items
      .filter(
        (item) =>
          item.status === "running" ||
          (item.status === "complete" && recent.has(item.id)),
      )
      .map((item) => item.id),
  );
  if (recent.size !== next.size || [...next].some((id) => !recent.has(id)))
    setRecent(next);
  const finish = useCallback(
    (id: string) =>
      setRecent((current) => {
        if (!current.has(id)) return current;
        const rest = new Set(current);
        rest.delete(id);
        return rest;
      }),
    [],
  );
  return items.map((item) => {
    const visible =
      staysVisible(item) || expandedIds?.has(item.id) || focused === item.id;
    if (!visible && !recent.has(item.id)) return null;
    return (
      <FoldedRow
        key={item.id}
        item={item}
        leaving={!visible}
        onFinish={finish}
        onFocus={() => setFocused(item.id)}
        onBlur={() => setFocused(undefined)}
      >
        {visible && children(item)}
      </FoldedRow>
    );
  });
}
