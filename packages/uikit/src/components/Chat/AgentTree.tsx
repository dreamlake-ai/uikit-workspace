import { ChatHoverSurface } from "./ChatHoverSurface";
import { useMemo, useState, type ReactNode } from "react";
import {
  ActivityDisclosure,
  ActivityRow,
  hasActivityContent,
} from "./ActivityRow";
import { AgentDetails } from "./AgentDetails";
import type { ChatActivityItem } from "./types";

export function orderActivity(items: readonly ChatActivityItem[]) {
  const nodes = new Map(items.map((item) => [item.id, item]));
  const parentOf = (item: ChatActivityItem) =>
    item.parentId &&
    ["agent", "tool"].includes(nodes.get(item.parentId)?.kind ?? "")
      ? item.parentId
      : undefined;
  const children = new Map<string, ChatActivityItem[]>();
  const roots: ChatActivityItem[] = [];
  const settled = new Set<string>();
  const cyclic = new Set<string>();
  for (const item of nodes.values()) {
    const path = new Set<string>();
    let id: string | undefined = item.id;
    while (id && nodes.has(id) && !settled.has(id)) {
      if (path.has(id)) {
        const first = id;
        do {
          cyclic.add(id);
          id = parentOf(nodes.get(id)!);
        } while (id && id !== first);
        break;
      }
      path.add(id);
      id = parentOf(nodes.get(id)!);
    }
    for (const seen of path) settled.add(seen);
  }
  for (const item of nodes.values()) {
    const parent = parentOf(item);
    if (parent && !cyclic.has(item.id)) {
      const siblings = children.get(parent) ?? [];
      siblings.push(item);
      children.set(parent, siblings);
    } else roots.push(item);
  }
  // Keep every agent visible even when the source contains missing parents or cycles.
  const stack = roots
    .reverse()
    .map((item) => ({ item, depth: 0, parentLabel: "" }));
  const rows: typeof stack = [];
  while (stack.length) {
    const row = stack.pop()!;
    rows.push(row);
    const nested = children.get(row.item.id) ?? [];
    for (let n = nested.length - 1; n >= 0; n--) {
      stack.push({
        item: nested[n],
        depth: row.depth + 1,
        parentLabel: row.item.label,
      });
    }
  }
  return rows;
}

// The flat DOM keeps deep or cyclic source records safe. List levels and
// explicit parent labels convey the same hierarchy as the branch guides.
export function ActivityBranch({
  depth,
  parentLabel,
  children,
}: {
  depth: number;
  parentLabel: string;
  children: ReactNode;
}) {
  const indent = Math.min(depth, 5) * 18;
  return (
    <li
      aria-level={depth + 1}
      className="relative min-w-0"
      style={{ paddingInlineStart: indent }}
    >
      {depth > 0 && (
        <span
          aria-hidden="true"
          data-chat-parent-guide=""
          className="pointer-events-none absolute inset-y-0 border-s border-current/15 after:absolute after:top-[11px] after:w-2 after:border-t after:border-current/15"
          style={{ insetInlineStart: indent - 12 }}
        />
      )}
      {parentLabel && <span className="sr-only">Child of {parentLabel}. </span>}
      {children}
    </li>
  );
}

export function AgentTree({
  items,
  selectedId,
  onSelect,
  renderDetail,
}: {
  items: readonly ChatActivityItem[];
  selectedId?: string;
  onSelect?: (item: ChatActivityItem) => void;
  renderDetail?: (item: ChatActivityItem) => ReactNode;
}) {
  const rows = useMemo(
    () => orderActivity(items.filter((item) => item.kind === "agent")),
    [items],
  );
  const [openId, setOpenId] = useState<string>();
  if (!rows.length) return null;
  return (
    <ChatHoverSurface>
      <div>
        <ul aria-label="Agents" className="m-0 list-none p-0">
          {rows.map(({ item, depth, parentLabel }) => (
            <ActivityBranch
              key={item.id}
              depth={depth}
              parentLabel={parentLabel}
            >
              {onSelect || (!item.detail?.trim() && !renderDetail) ? (
                <ActivityRow
                  item={item}
                  selected={item.id === selectedId}
                  onSelect={onSelect}
                />
              ) : (
                <ActivityDisclosure
                  item={item}
                  open={openId === item.id}
                  onOpenChange={(next) => setOpenId(next ? item.id : undefined)}
                >
                  {() => {
                    const rich = renderDetail?.(item);
                    if (!item.detail?.trim() && !hasActivityContent(rich))
                      return null;
                    return (
                      <AgentDetails inline item={item}>
                        {rich}
                      </AgentDetails>
                    );
                  }}
                </ActivityDisclosure>
              )}
            </ActivityBranch>
          ))}
        </ul>
      </div>
    </ChatHoverSurface>
  );
}
