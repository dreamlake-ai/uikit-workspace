import {
  Children,
  Fragment,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { Spinner } from "../Spinner";
import { ActivityRow, buttonStyle, staysVisible } from "./ActivityRow";
import { FoldedActivityRows } from "./FoldedActivityRows";
import { AgentTree } from "./AgentTree";
import { AgentDetails } from "./AgentDetails";
import type { ChatActivityItem } from "./types";

export interface ActivityTimelineProps {
  items: readonly ChatActivityItem[];
  label?: string;
  children?: ReactNode;
  defaultOpen?: boolean;
  onSelect?: (item: ChatActivityItem) => void;
  renderSummary?: (item: ChatActivityItem) => ReactNode;
  renderDetail?: (item: ChatActivityItem) => ReactNode;
}

export function ActivityTimeline({
  items,
  label,
  children,
  defaultOpen = false,
  onSelect,
  renderDetail,
  renderSummary,
}: ActivityTimelineProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [selection, setSelection] = useState<{
    origin: string;
    selected: string;
  }>();
  const panel = useRef<HTMLDivElement>(null);
  const scroll = useRef<{ node: HTMLElement; top: number } | null>(null);
  const origin = useRef<HTMLElement | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const item = items.find((entry) => entry.id === selection?.selected);
  const selectedOrigin = item && selection?.origin;
  useLayoutEffect(() => {
    const back =
      panel.current?.querySelector<HTMLButtonElement>("[data-chat-back]");
    if (!selectedOrigin || !back) return;
    back.focus({ preventScroll: true });
    const scroller = scroll.current?.node;
    if (scroller) {
      const distance =
        back.getBoundingClientRect().bottom -
        scroller.getBoundingClientRect().bottom;
      if (distance > 0) scroller.scrollTop += distance;
    }
  }, [selectedOrigin]);
  const running = items.filter((entry) => entry.status === "running").length;
  // Keep the inspected call at its original row even if it completes while folded.
  const visibleWhenFolded = (entry: ChatActivityItem) =>
    staysVisible(entry) || entry.id === selectedOrigin;
  const pinned = items.filter(visibleWhenFolded);

  const agentCount = items.filter((entry) => entry.kind === "agent").length;
  const toolCount = items.filter((entry) => entry.kind === "tool").length;
  const counts = [
    agentCount && `${agentCount} ${agentCount === 1 ? "agent" : "agents"}`,
    toolCount && `${toolCount} ${toolCount === 1 ? "tool call" : "tool calls"}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const owner = item?.parentId
    ? items.find(
        (entry) =>
          entry.kind === "agent" &&
          entry.id === item.parentId &&
          entry.id !== item.id,
      )
    : undefined;
  const expandable =
    pinned.length < items.length ||
    Children.toArray(children).length > 0 ||
    (!!renderSummary && items.some((entry) => entry.kind === "summary"));
  function select(entry: ChatActivityItem, trigger: HTMLButtonElement) {
    if (onSelect) return onSelect(entry);
    origin.current = trigger;
    const boundary =
      trigger.closest<HTMLElement>(
        "[data-chat-viewport], [data-chat-panel-body]",
      ) ?? trigger.closest<HTMLElement>('[role="log"], [data-chat-panel]');
    let scroller = trigger.parentElement;
    while (boundary && scroller && scroller !== document.body) {
      if (
        /(auto|scroll)/.test(getComputedStyle(scroller).overflowY) &&
        scroller.scrollHeight > scroller.clientHeight
      )
        break;
      if (scroller === boundary) {
        scroller = null;
        break;
      }
      scroller = scroller.parentElement;
    }
    scroll.current =
      boundary && scroller && scroller !== document.body
        ? { node: scroller, top: scroller.scrollTop }
        : null;
    setSelection({ origin: entry.id, selected: entry.id });
  }
  function close() {
    setSelection(undefined);
    requestAnimationFrame(() => {
      const source = origin.current;
      const rows = host.current?.querySelectorAll<HTMLButtonElement>("button");
      const original = Array.from(rows ?? []).find(
        (row) =>
          row.getAttribute("aria-label") ===
            source?.getAttribute("aria-label") && !row.closest("[inert]"),
      );
      const target =
        source?.isConnected && !source.closest("[inert]")
          ? source
          : (original ?? host.current?.querySelector("button"));
      target?.focus({ preventScroll: true });
      if (scroll.current?.node.isConnected)
        scroll.current.node.scrollTop = scroll.current.top;
    });
  }
  function details() {
    if (!item || !selection) return null;
    return (
      <div
        ref={panel}
        role="region"
        aria-label="Selected activity"
        data-chat-detail=""
        className="my-1 ml-2 min-w-0 border-l-2 border-uikit-tree-guide py-2 pl-3 pr-1"
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.defaultPrevented) {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
      >
        <AgentDetails item={item} onClose={close}>
          {owner && item.kind !== "agent" && (
            <p className="text-uikit-12 text-uikit-muted">
              Agent: {owner.label}
            </p>
          )}
          {renderDetail?.(item)}
        </AgentDetails>
        {agentCount > 0 && (
          <div className="mt-2 border-t border-uikit-faint pt-1">
            <AgentTree
              items={items}
              selectedId={item.id}
              onSelect={(agent) =>
                setSelection({ origin: selection.origin, selected: agent.id })
              }
            />
          </div>
        )}
      </div>
    );
  }
  function row(entry: ChatActivityItem, expanded: boolean) {
    const custom =
      expanded && entry.kind === "summary" ? renderSummary?.(entry) : undefined;
    return (
      <Fragment key={entry.id}>
        {custom == null ? (
          <ActivityRow item={entry} onSelect={select} />
        ) : (
          <div className="min-w-0">
            {custom}
            <button
              type="button"
              aria-label={`Inspect ${entry.label}`}
              className={`min-h-9 px-2 text-uikit-12 text-uikit-muted ${buttonStyle}`}
              onClick={(event) => select(entry, event.currentTarget)}
            >
              Inspect details
            </button>
          </div>
        )}
        {selectedOrigin === entry.id && details()}
      </Fragment>
    );
  }
  if (!items.length && !children) return null;
  return (
    <div
      ref={host}
      data-chat-activity=""
      className="min-w-0 border-y border-uikit-faint py-1 text-uikit-ink"
    >
      <Collapsible open={open} onOpenChange={setOpen}>
        {expandable ? (
          <CollapsibleTrigger
            className={`flex min-h-10 w-full items-center gap-2 px-2 py-1 text-uikit-13 font-medium ${buttonStyle}`}
          >
            {running > 0 && <Spinner aria-hidden="true" />}
            <span>{label ?? (counts || "Activity")}</span>
            <CollapsibleChevron size={14} />
          </CollapsibleTrigger>
        ) : (
          <div className="flex min-h-10 items-center gap-2 px-2 text-uikit-13 font-medium">
            {running > 0 && <Spinner aria-hidden="true" />}
            {label ?? (counts || "Activity")}
          </div>
        )}
        <span role="status" className="sr-only">
          {running} running.{" "}
          {
            items.filter(
              (entry) => staysVisible(entry) && entry.status !== "running",
            ).length
          }{" "}
          need attention.
        </span>
        {!open && (
          <FoldedActivityRows
            items={items}
            selectedOrigin={selectedOrigin || undefined}
          >
            {(entry) => row(entry, false)}
          </FoldedActivityRows>
        )}
        <CollapsibleContent>
          {open && (
            <div
              role="group"
              aria-label="Work details"
              className="ml-2 border-l border-uikit-tree-guide py-1 pl-2"
            >
              {items.map((entry) => row(entry, true))}
              {children}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
