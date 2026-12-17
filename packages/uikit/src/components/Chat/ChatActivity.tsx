import { ChatHoverSurface } from "./ChatHoverSurface";
import { Children, useMemo, useState, type ReactNode } from "react";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { Spinner } from "../Spinner";
import { cn } from "../../lib/utils";
import {
  ActivityDisclosure,
  ActivityRow,
  hasActivityContent,
  staysVisible,
} from "./ActivityRow";
import { chatDisclosureStyle, chatItemStyle } from "./chatItemStyles";
import { FoldedActivityRows } from "./FoldedActivityRows";
import { ActivityBranch, orderActivity } from "./AgentTree";
import { AgentDetails } from "./AgentDetails";
import type { ChatActivityItem } from "./types";

export interface ChatActivityProps {
  items: readonly ChatActivityItem[];
  label?: string;
  /** One stable line while folded, with a short public description of the work. */
  brief?: string;
  children?: ReactNode;
  defaultOpen?: boolean;
  onSelect?: (item: ChatActivityItem) => void;
  renderSummary?: (item: ChatActivityItem) => ReactNode;
  renderDetail?: (item: ChatActivityItem) => ReactNode;
}

export function ChatActivity({
  items,
  label,
  brief,
  children,
  defaultOpen = false,
  onSelect,
  renderDetail,
  renderSummary,
}: ChatActivityProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  function toggleDetail(id: string, next: boolean) {
    setExpandedIds((previous) => {
      const selected = new Set(previous);
      if (next) selected.add(id);
      else selected.delete(id);
      return selected;
    });
  }
  const ordered = useMemo(
    () => (open ? orderActivity(items) : []),
    [open, items],
  );
  const running = items.filter((entry) => entry.status === "running").length;
  const attention = items.filter(
    (entry) => staysVisible(entry) && entry.status !== "running",
  ).length;
  const agentCount = items.filter((entry) => entry.kind === "agent").length;
  const toolCount = items.filter((entry) => entry.kind === "tool").length;
  const counts = [
    running ? "Working…" : "Worked",
    items.some((item) => item.kind === "summary") && "Thinking",
    agentCount && `${agentCount} ${agentCount === 1 ? "agent" : "agents"}`,
    toolCount && `${toolCount} ${toolCount === 1 ? "tool call" : "tool calls"}`,
    attention && `${attention} ${attention === 1 ? "needs" : "need"} attention`,
  ]
    .filter(Boolean)
    .join(" · ");
  const compact = brief !== undefined;
  const expandable =
    compact ||
    items.some((item) => item.parentId || !staysVisible(item)) ||
    Children.toArray(children).length > 0 ||
    (!!renderSummary && items.some((entry) => entry.kind === "summary"));

  function row(entry: ChatActivityItem, expandedGroup: boolean) {
    const custom =
      expandedGroup && entry.kind === "summary"
        ? renderSummary?.(entry)
        : undefined;
    // A renderer for tool results should not add a second summary disclosure.
    if (hasActivityContent(custom) && !entry.detail?.trim() && !onSelect)
      return <div className="py-1">{custom}</div>;
    const actionLabel = custom != null ? `Inspect ${entry.label}` : undefined;
    const result = () => {
      const rich = renderDetail?.(entry) ?? custom;
      if (!entry.detail?.trim() && !hasActivityContent(rich)) return null;
      const owner =
        !expandedGroup &&
        entry.parentId &&
        items.find(
          (actor) =>
            actor.id === entry.parentId &&
            actor.kind === "agent" &&
            actor.id !== entry.id,
        );
      return (
        <>
          {owner && (
            <p className="m-0 mb-1 text-uikit-11 text-uikit-muted">
              Called by {owner.label}
            </p>
          )}
          <AgentDetails inline item={entry}>
            {rich}
          </AgentDetails>
        </>
      );
    };
    return (
      <>
        {onSelect || (!entry.detail?.trim() && !renderDetail) ? (
          <ActivityRow
            item={entry}
            compact={compact}
            actionLabel={actionLabel}
            onSelect={onSelect}
          />
        ) : (
          <ActivityDisclosure
            item={entry}
            compact={compact}
            actionLabel={actionLabel}
            open={expandedIds.has(entry.id)}
            onOpenChange={(next) => toggleDetail(entry.id, next)}
          >
            {result}
          </ActivityDisclosure>
        )}
        {custom != null && (onSelect || !expandedIds.has(entry.id)) && (
          <div className="ms-3 ps-3">{custom}</div>
        )}
      </>
    );
  }
  if (!items.length && !children) return null;
  const header = (
    <>
      {!compact && running > 0 && <Spinner size={12} aria-hidden="true" />}
      <span
        className={
          compact ? "min-w-0 max-w-[65%] truncate" : "min-w-0 break-words"
        }
      >
        {label ?? (counts || "Activity")}
      </span>
      {compact && brief && (
        <span aria-hidden="true" className="min-w-0 truncate text-uikit-muted">
          · {brief}
        </span>
      )}
      {compact && running > 0 && <Spinner size={12} aria-hidden="true" />}
    </>
  );
  const headingStyle = cn(
    expandable ? chatDisclosureStyle : "py-1 text-uikit-12 leading-4",
    compact && "h-7 w-full ms-0 px-0 overflow-hidden whitespace-nowrap",
    attention ? "text-[var(--tone-amber-text)]" : "text-uikit-muted",
  );
  return (
    <ChatHoverSurface>
      <div
        data-chat-activity=""
        data-chat-compact={compact || undefined}
        className="min-w-0 text-uikit-ink"
      >
        <Collapsible open={open} onOpenChange={setOpen}>
          {expandable ? (
            <CollapsibleTrigger
              title={
                compact
                  ? [label ?? counts, brief].filter(Boolean).join(" · ")
                  : undefined
              }
              className={`${headingStyle} ${chatItemStyle}`}
            >
              {header}
              <CollapsibleChevron size={12} />
            </CollapsibleTrigger>
          ) : (
            <div className={headingStyle}>{header}</div>
          )}
          {(running > 0 || attention > 0) && (
            <span role="status" className="sr-only">
              {running} running. {attention} need attention.
            </span>
          )}
          {!compact && !open && (
            <div className="ms-2">
              <FoldedActivityRows items={items} expandedIds={expandedIds}>
                {(entry) => row(entry, false)}
              </FoldedActivityRows>
            </div>
          )}
          <CollapsibleContent>
            {open && (
              <div
                role="group"
                aria-label="Work details"
                className="ms-1.5 border-s border-current/15 ps-3"
              >
                <ul
                  aria-label="Turn activity"
                  className={cn(
                    "m-0 list-none p-0",
                    compact &&
                      "[&>li:nth-child(odd)]:bg-uikit-ink-5 [&>li]:rounded-md",
                  )}
                >
                  {ordered.map(({ item, depth, parentLabel }) => (
                    <ActivityBranch
                      key={item.id}
                      depth={depth}
                      parentLabel={parentLabel}
                    >
                      {row(item, true)}
                    </ActivityBranch>
                  ))}
                </ul>
                {children}
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>
    </ChatHoverSurface>
  );
}
