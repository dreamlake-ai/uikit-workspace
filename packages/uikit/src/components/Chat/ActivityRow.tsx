import { ChatHoverFallback } from "./ChatHoverSurface";
import {
  AlertCircle,
  Check,
  ChevronRight,
  Clock3,
  CircleX,
  CircleSlash,
} from "lucide-react";
import {
  Children,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "../../lib/utils";
import { Spinner } from "../Spinner";
import { chatItemStyle } from "./chatItemStyles";
export { chatItemStyle as buttonStyle } from "./chatItemStyles";
import type { ChatActivityItem } from "./types";

export const statusText: Record<ChatActivityItem["status"], string> = {
  running: "Running",
  complete: "Complete",
  failed: "Failed",
  cancelled: "Cancelled",
  uncertain: "Uncertain",
  pending: "Pending",
  interrupted: "Interrupted",
};

export function hasActivityContent(node: ReactNode) {
  return Children.toArray(node).some(
    (child) => typeof child !== "string" || child.trim().length > 0,
  );
}

export const staysVisible = (item: ChatActivityItem) =>
  item.status === "running" ||
  ["failed", "pending", "uncertain", "interrupted"].includes(item.status);

interface ActivityRowProps {
  item: ChatActivityItem;
  onSelect?: (item: ChatActivityItem) => void;
  selected?: boolean;
  expanded?: boolean;
  controls?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  compact?: boolean;
  actionLabel?: string;
}

export function ActivityRow({
  item,
  onSelect,
  selected,
  expanded,
  controls,
  buttonRef,
  compact,
  actionLabel,
}: ActivityRowProps) {
  const { status } = item;
  const progress = status === "running" ? item.progress : undefined;
  const StatusIcon =
    status === "complete"
      ? Check
      : status === "cancelled"
        ? CircleSlash
        : status === "failed"
          ? CircleX
          : status === "pending"
            ? Clock3
            : AlertCircle;
  const tone =
    status === "failed"
      ? "text-[var(--tone-red-text)]"
      : status === "complete"
        ? "text-[var(--tone-green-text)]"
        : ["pending", "uncertain", "interrupted"].includes(status)
          ? "text-[var(--tone-amber-text)]"
          : "text-uikit-muted";
  const content = (
    <>
      {status === "running" ? (
        <Spinner size={12} aria-hidden="true" />
      ) : (
        <StatusIcon
          size={12}
          aria-hidden="true"
          className={cn("shrink-0", tone)}
        />
      )}
      <span
        className={cn(
          compact
            ? "col-start-2 truncate font-medium text-uikit-ink"
            : "min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]",
          !compact && item.kind === "tool" && tone,
          (selected || expanded) && "font-medium",
        )}
      >
        {item.label}
      </span>
      <span
        className={cn(
          compact
            ? "col-start-2 row-start-2 truncate text-uikit-11"
            : "min-w-0 break-words",
          tone,
        )}
      >
        {progress ?? statusText[status]}
      </span>
      {onSelect && (
        <ChevronRight
          aria-hidden="true"
          size={11}
          className={cn(
            "shrink-0 text-uikit-muted",
            compact && "col-start-3 row-start-1 row-span-2",
            expanded && "rotate-90",
          )}
        />
      )}
    </>
  );
  const row = compact
    ? "grid h-11 w-full min-w-0 grid-cols-[14px_minmax(0,1fr)_12px] grid-rows-2 items-center gap-x-1.5 px-2 py-1 text-uikit-12 leading-4 [&>:first-child]:row-span-2"
    : "flex w-fit max-w-full min-w-0 items-center gap-1 px-1 text-uikit-12 leading-[18px] text-uikit-muted";
  return onSelect ? (
    <ChatHoverFallback>
      <button
        ref={buttonRef}
        type="button"
        className={cn(row, chatItemStyle, "pointer-coarse:min-h-6")}
        aria-label={
          actionLabel ??
          `${item.label}, ${statusText[status]}${progress ? `, ${progress}` : ""}`
        }
        aria-current={selected || undefined}
        aria-expanded={expanded}
        aria-controls={controls}
        onClick={() => onSelect(item)}
      >
        {content}
      </button>
    </ChatHoverFallback>
  ) : (
    <span className={cn(row, "min-h-[18px]")}>{content}</span>
  );
}

function readingViewport(trigger: HTMLElement) {
  const boundary =
    trigger.closest<HTMLElement>(
      "[data-chat-viewport], [data-chat-panel-body]",
    ) ?? trigger.closest<HTMLElement>('[role="log"], [data-chat-panel]');
  if (!boundary) return;
  let node: HTMLElement | null = trigger;
  let nearest: HTMLElement | undefined;
  while (node && node !== document.body) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) {
      nearest ??= node;
      if (node.scrollHeight > node.clientHeight) return node;
    }
    if (node === boundary) break;
    node = node.parentElement;
  }
  return nearest;
}

export function useDisclosureViewport<T extends HTMLElement = HTMLDivElement>(
  expanded: boolean,
) {
  const button = useRef<HTMLButtonElement>(null);
  const detail = useRef<T>(null);
  const viewport = useRef<{ node: HTMLElement; top: number } | undefined>(
    undefined,
  );
  const requested = useRef<"open" | "close" | null>(null);

  function prepareChange(next: boolean) {
    const trigger = button.current;
    if (!trigger) return;
    if (next) {
      const node = readingViewport(trigger);
      viewport.current = node && { node, top: node.scrollTop };
    }
    requested.current = next ? "open" : "close";
    trigger.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    const saved = viewport.current;
    const action = requested.current;
    requested.current = null;
    if (!saved?.node.isConnected) return;
    if (action === "close" && !expanded) {
      saved.node.scrollTop = saved.top;
    } else if (
      action === "open" &&
      expanded &&
      detail.current &&
      button.current
    ) {
      const panel = saved.node.getBoundingClientRect();
      const row = button.current.getBoundingClientRect();
      const result = detail.current.getBoundingClientRect();
      // Show a short result, or just the first lines of a long result. Keep
      // the same disclosure control visible and never scroll the outer page.
      const end =
        result.height + row.height + 4 <= panel.height
          ? result.bottom
          : result.top + Math.min(result.height, 48);
      const distance = Math.min(end - panel.bottom + 2, row.top - panel.top);
      if (distance > 0) saved.node.scrollTop += distance;
    }
  }, [expanded]);
  return { button, detail, prepareChange };
}

/** An inline disclosure owns its trigger and restores only its transcript scroller. */
export function ActivityDisclosure({
  item,
  open,
  onOpenChange,
  children,
  compact,
  actionLabel,
}: {
  item: ChatActivityItem;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode | (() => ReactNode);
  compact?: boolean;
  actionLabel?: string;
}) {
  const [local, setLocal] = useState(false);
  const expanded = open ?? local;
  const regionId = useId();
  // A host may return no authorized result. Resolve only on selection,
  // keep focus on the trigger, and leave the closed row available for later updates.
  const content = expanded
    ? typeof children === "function"
      ? children()
      : children
    : null;
  const visible = expanded && hasActivityContent(content);
  const { button, detail, prepareChange } = useDisclosureViewport(visible);
  useLayoutEffect(() => {
    if (expanded && !visible) {
      if (open === undefined) setLocal(false);
      onOpenChange?.(false);
    }
  }, [expanded, visible, open, onOpenChange]);
  function toggle(next: boolean) {
    prepareChange(next);
    if (open === undefined) setLocal(next);
    onOpenChange?.(next);
  }
  return (
    <div
      className="min-w-0"
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          toggle(false);
        }
      }}
    >
      <ActivityRow
        item={item}
        buttonRef={button}
        onSelect={() => toggle(!expanded)}
        expanded={visible}
        controls={regionId}
        compact={compact}
        actionLabel={actionLabel}
      />
      <div ref={detail} id={regionId} hidden={!visible}>
        {visible && (
          <div
            role="region"
            aria-label="Selected activity"
            data-chat-detail=""
            className="min-w-0 py-1 ps-3 pe-1 text-uikit-12 [overflow-wrap:anywhere]"
          >
            {content}
          </div>
        )}
      </div>
    </div>
  );
}
