import { Children, useMemo, useState, type ReactNode } from "react";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { Spinner } from "../Spinner";
import { ActivityDisclosure, ActivityRow, staysVisible } from "./ActivityRow";
import { chatItemStyle } from "./chatItemStyles";
import { FoldedActivityRows } from "./FoldedActivityRows";
import { ActivityBranch, orderActivity } from "./AgentTree";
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
    agentCount && `${agentCount} ${agentCount === 1 ? "agent" : "agents"}`,
    toolCount && `${toolCount} ${toolCount === 1 ? "tool call" : "tool calls"}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const expandable =
    items.some((item) => item.parentId || !staysVisible(item)) ||
    Children.toArray(children).length > 0 ||
    (!!renderSummary && items.some((entry) => entry.kind === "summary"));

  function row(entry: ChatActivityItem, expandedGroup: boolean) {
    const custom =
      expandedGroup && entry.kind === "summary"
        ? renderSummary?.(entry)
        : undefined;
    const actionLabel = custom != null ? `Inspect ${entry.label}` : undefined;
    const result = () => {
      const rich = renderDetail?.(entry);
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
            {rich ?? custom}
          </AgentDetails>
        </>
      );
    };
    return (
      <>
        {onSelect ? (
          <ActivityRow
            item={entry}
            actionLabel={actionLabel}
            onSelect={onSelect}
          />
        ) : (
          <ActivityDisclosure
            item={entry}
            actionLabel={actionLabel}
            open={entry.id === selectedId}
            onOpenChange={(next) => setSelectedId(next ? entry.id : undefined)}
          >
            {result}
          </ActivityDisclosure>
        )}
        {custom != null && (onSelect || entry.id !== selectedId) && (
          <div className="ms-3 ps-3">{custom}</div>
        )}
      </>
    );
  }
  if (!items.length && !children) return null;
  const header = (
    <>
      {running > 0 && <Spinner size={12} aria-hidden="true" />}
      <span className="min-w-0 break-words">
        {label ?? (counts || "Activity")}
      </span>
    </>
  );
  const headingStyle =
    "flex min-h-6 w-fit max-w-full min-w-0 items-center gap-1 px-1 py-1 text-uikit-12 font-medium text-uikit-muted";
  return (
    <div data-chat-activity="" className="min-w-0 text-uikit-ink">
      <Collapsible open={open} onOpenChange={setOpen}>
        {expandable ? (
          <CollapsibleTrigger
            className={`${headingStyle} ${chatItemStyle} pointer-coarse:min-h-11`}
          >
            {header}
            <CollapsibleChevron size={12} />
          </CollapsibleTrigger>
        ) : (
          <div className={headingStyle}>{header}</div>
        )}
        <span role="status" className="sr-only">
          {running} running. {attention} need attention.
        </span>
        {!open && (
          <div className="ms-2">
            <FoldedActivityRows items={items} selectedOrigin={selectedId}>
              {(entry) => row(entry, false)}
            </FoldedActivityRows>
          </div>
        )}
        <CollapsibleContent>
          {open && (
            <div
              role="group"
              aria-label="Work details"
              className="ms-1 border-s border-uikit-tree-guide ps-3"
            >
              <ul aria-label="Turn activity" className="m-0 list-none p-0">
                {ordered.map(({ item, depth, last, parentLabel }) => (
                  <ActivityBranch
                    key={item.id}
                    depth={depth}
                    last={last}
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
  );
}
