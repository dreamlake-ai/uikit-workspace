import { Children, Fragment, useRef, useState, type ReactNode } from "react";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { Drawer, DrawerContent } from "../Drawer";
import { Spinner } from "../Spinner";
import { ActivityRow, buttonStyle, staysVisible } from "./ActivityRow";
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
  const [selectedId, setSelectedId] = useState<string>();
  const origin = useRef<HTMLElement | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const item = items.find((entry) => entry.id === selectedId);
  const running = items.filter((entry) => entry.status === "running").length;
  const pinned = items.filter(staysVisible);
  const compact = items.filter((entry) => !staysVisible(entry));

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
    setSelectedId(entry.id);
  }
  function close() {
    setSelectedId(undefined);
    requestAnimationFrame(() => {
      const target = origin.current?.isConnected
        ? origin.current
        : host.current?.querySelector("button");
      target?.focus({ preventScroll: true });
    });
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
          {pinned.filter((entry) => entry.status !== "running").length} need
          attention.
        </span>
        {!open && pinned.map((entry) => row(entry, false))}
        <CollapsibleContent>
          {(open || expandable) && (
            <div
              role={open ? "group" : undefined}
              aria-label="Work details"
              className="ml-2 border-l border-uikit-tree-guide py-1 pl-2"
            >
              {(open ? items : compact).map((entry) => row(entry, true))}
              {children}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
      {item && (
        <Drawer
          open
          direction="right"
          onOpenChange={(next) => {
            if (!next) close();
          }}
        >
          <DrawerContent
            managedFocus
            returnFocus={false}
            aria-label="Work details"
            className="w-[360px] max-w-[95vw] overflow-y-auto"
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
              <div className="mt-4 border-t border-uikit-faint pt-3">
                <h4 className="m-0 px-2 text-uikit-12 font-medium">Agents</h4>
                <AgentTree
                  items={items}
                  selectedId={item.id}
                  onSelect={(entry) => setSelectedId(entry.id)}
                />
              </div>
            )}
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
