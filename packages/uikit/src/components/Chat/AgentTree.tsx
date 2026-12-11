import { useMemo } from "react";
import { TreeBranchGuides } from "../TreeView/TreeBranchGuides";
import { ActivityRow } from "./ActivityRow";
import type { ChatActivityItem } from "./types";

function orderAgents(items: readonly ChatActivityItem[]) {
  const nodes = new Map(
    items
      .filter((item) => item.kind === "agent")
      .map((item) => [item.id, item]),
  );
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
          id = nodes.get(id)?.parentId;
        } while (id && id !== first);
        break;
      }
      path.add(id);
      id = nodes.get(id)?.parentId;
    }
    for (const seen of path) settled.add(seen);
  }
  for (const item of nodes.values()) {
    if (item.parentId && nodes.has(item.parentId) && !cyclic.has(item.id)) {
      const siblings = children.get(item.parentId) ?? [];
      siblings.push(item);
      children.set(item.parentId, siblings);
    } else roots.push(item);
  }
  // Keep every agent visible even when the source contains missing parents or cycles.
  const stack = roots
    .reverse()
    .map((item) => ({ item, depth: 0, last: true, parentLabel: "" }));
  const rows: typeof stack = [];
  while (stack.length) {
    const row = stack.pop()!;
    rows.push(row);
    const nested = children.get(row.item.id) ?? [];
    for (let n = nested.length - 1; n >= 0; n--) {
      stack.push({
        item: nested[n],
        depth: row.depth + 1,
        last: n === nested.length - 1,
        parentLabel: row.item.label,
      });
    }
  }
  return rows;
}

export function AgentTree({
  items,
  selectedId,
  onSelect,
}: {
  items: readonly ChatActivityItem[];
  selectedId?: string;
  onSelect?: (item: ChatActivityItem) => void;
}) {
  const rows = useMemo(() => orderAgents(items), [items]);
  if (!rows.length) return null;
  return (
    <ul aria-label="Agents" className="m-0 list-none p-0">
      {rows.map(({ item, depth, last, parentLabel }) => (
        <li
          key={item.id}
          className="relative"
          style={{ paddingInlineStart: Math.min(depth, 6) * 14 }}
        >
          {depth > 0 && (
            <TreeBranchGuides
              branch
              isLast={last}
              step={14}
              style={{ left: (Math.min(depth, 6) - 1) * 14 }}
            />
          )}
          {parentLabel && (
            <span className="sr-only">Child of {parentLabel}. </span>
          )}
          <ActivityRow
            item={item}
            selected={item.id === selectedId}
            onSelect={onSelect}
          />
        </li>
      ))}
    </ul>
  );
}
