import { type ReactNode, useCallback, useMemo, useState } from "react";
import { type TreeDataItem, type TreeDataItemWithMeta } from "./types";

/** Get all descendant node IDs of a node. */
export function getDescendantIds<T extends TreeDataItem>(
  itemId: string,
  data: TreeDataItemWithMeta<T>[],
  childrenMap: Map<string | null, T[]>,
): string[] {
  const descendants: string[] = [];
  const children = childrenMap.get(itemId) || [];
  children.forEach((child) => {
    descendants.push(child.id);
    descendants.push(...getDescendantIds(child.id, data, childrenMap));
  });
  return descendants;
}

/** Get all ancestor node IDs of a node. */
export function getAncestorIds<T extends TreeDataItem>(
  itemId: string,
  data: TreeDataItemWithMeta<T>[],
): string[] {
  const ancestors: string[] = [];
  const dataMap = new Map(data.map((item) => [item.id, item]));
  let current = dataMap.get(itemId)?.parentId;
  while (current) {
    ancestors.push(current);
    current = dataMap.get(current)?.parentId;
  }
  return ancestors;
}

/** True if an ancestor is selected. */
export function isIndirectlySelected<T extends TreeDataItem>(
  itemId: string,
  selectedIds: Set<string>,
  data: TreeDataItemWithMeta<T>[],
): boolean {
  return getAncestorIds(itemId, data).some((ancestorId) =>
    selectedIds.has(ancestorId),
  );
}

/** selected | indirect | unselected. */
export function getMultiSelectState<T extends TreeDataItem>(
  itemId: string,
  selectedIds: Set<string>,
  data: TreeDataItemWithMeta<T>[],
): "selected" | "indirect" | "unselected" {
  if (isIndirectlySelected(itemId, selectedIds, data)) return "indirect";
  if (selectedIds.has(itemId)) return "selected";
  return "unselected";
}

/** IDs spanning a shift-range from lastSelectedId to currentId. */
export function getRangeIds<T extends TreeDataItem>(
  lastSelectedId: string | null,
  currentId: string,
  data: TreeDataItemWithMeta<T>[],
): string[] {
  if (!lastSelectedId) return [currentId];
  const lastIndex = data.findIndex((item) => item.id === lastSelectedId);
  const currentIndex = data.findIndex((item) => item.id === currentId);
  if (lastIndex === -1 || currentIndex === -1) return [currentId];
  const startIndex = Math.min(lastIndex, currentIndex);
  const endIndex = Math.max(lastIndex, currentIndex);
  const rangeIds: string[] = [];
  for (let i = startIndex; i <= endIndex; i++) rangeIds.push(data[i].id);
  return rangeIds;
}

/** Drop indirectly-selected descendants, keeping only directly selected nodes. */
export function cleanIndirectSelectedNodes<T extends TreeDataItem>(
  selectedIds: Set<string>,
  data: TreeDataItemWithMeta<T>[],
): Set<string> {
  const cleanedIds = new Set<string>();
  for (const id of selectedIds) {
    if (!isIndirectlySelected(id, selectedIds, data)) cleanedIds.add(id);
  }
  return cleanedIds;
}

/** Whether the prev/next rows are selected (for grouped-radius styling). */
export function getAdjacentSelectionState<T extends TreeDataItem>(
  itemId: string,
  selectedIds: Set<string>,
  data: TreeDataItemWithMeta<T>[],
): { hasPrevSelected: boolean; hasNextSelected: boolean } {
  const currentIndex = data.findIndex((item) => item.id === itemId);
  if (currentIndex === -1)
    return { hasPrevSelected: false, hasNextSelected: false };
  const prevIndex = currentIndex - 1;
  const hasPrevSelected =
    prevIndex >= 0 &&
    getMultiSelectState(data[prevIndex].id, selectedIds, data) !== "unselected";
  const nextIndex = currentIndex + 1;
  const hasNextSelected =
    nextIndex < data.length &&
    getMultiSelectState(data[nextIndex].id, selectedIds, data) !== "unselected";
  return { hasPrevSelected, hasNextSelected };
}

export interface TreeSearchOptions {
  query: string;
  isCaseSensitive: boolean;
  /** Compiled once per search. Null for literal searches. */
  regex: RegExp | null;
}

/** Tree search with label highlighting and the ancestor path of each match. */
export function useTreeSearch<T extends TreeDataItem>({
  data,
  searchQuery,
  isCaseSensitive = false,
  isRegex = false,
  matchItem,
}: {
  data: T[];
  searchQuery: string;
  isCaseSensitive?: boolean;
  isRegex?: boolean;
  /** Optionally search additional fields. Only direct matches count. */
  matchItem?: (item: T, options: TreeSearchOptions) => boolean;
}) {
  const pattern = useMemo(() => {
    if (!searchQuery) return null;
    try {
      return new RegExp(
        isRegex
          ? searchQuery
          : searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        isCaseSensitive ? "" : "i",
      );
    } catch {
      return null;
    }
  }, [searchQuery, isCaseSensitive, isRegex]);

  const { filteredData, matchingIds } = useMemo(() => {
    const matchingIds = new Set<string>();
    if (!searchQuery) return { filteredData: data, matchingIds };
    if (!pattern) return { filteredData: [], matchingIds };

    const parents = new Map(data.map((item) => [item.id, item.parentId]));
    const included = new Set<string>();
    const options = {
      query: searchQuery,
      isCaseSensitive,
      regex: isRegex ? pattern : null,
    };
    for (const item of data) {
      if (!(matchItem ? matchItem(item, options) : pattern.test(item.label)))
        continue;
      matchingIds.add(item.id);
      let id: string | null = item.id;
      while (id != null && !included.has(id)) {
        included.add(id);
        id = parents.get(id) ?? null;
      }
    }
    return {
      filteredData: data.filter((item) => included.has(item.id)),
      matchingIds,
    };
  }, [searchQuery, isCaseSensitive, isRegex, data, pattern, matchItem]);

  const renderLabel = useCallback(
    (label: string, itemId: string) => {
      if (!pattern || !matchingIds.has(itemId)) return label;
      const parts: ReactNode[] = [];
      let offset = 0;
      // Regex capture groups aren't pieces of the label. Use only whole matches.
      for (const hit of label.matchAll(
        new RegExp(pattern.source, pattern.flags + "g"),
      )) {
        const index = hit.index!;
        if (hit[0].length === 0) continue;
        parts.push(label.slice(offset, index));
        parts.push(
          <span
            key={index}
            className="rounded-uikit-badge bg-uikit-tone-amber/30"
          >
            {hit[0]}
          </span>,
        );
        offset = index + hit[0].length;
      }
      if (!offset) return label;
      parts.push(label.slice(offset));
      return <>{parts}</>;
    },
    [pattern, matchingIds],
  );

  return {
    filteredData,
    matchingIds,
    searchResultsCount: matchingIds.size,
    isRegexValid: !searchQuery || pattern !== null,
    renderLabel,
    hasActiveSearch: !!searchQuery,
  };
}

/** Manage tree expand/collapse + compute visible/flattened data with metadata. */
export function useTreeState<T extends TreeDataItem>({
  data,
  defaultExpanded = true,
  expandedItems: externalExpandedItems,
  onToggleItem: externalOnToggleItem,
}: {
  data: T[];
  defaultExpanded?: boolean;
  expandedItems?: Set<string>;
  onToggleItem?: (id: string) => void;
}) {
  const [internalExpandedItems, setInternalExpandedItems] = useState(() => {
    const initial = new Set<string>();
    if (defaultExpanded) {
      // Any row that is some other row's parent is collapsible (matches the
      // expand chevron, which shows whenever a row has descendants) — no
      // explicit `isCollapsible` flag required.
      const parentIds = new Set(
        data.map((item) => item.parentId).filter((p): p is string => p != null),
      );
      data.forEach((item) => parentIds.has(item.id) && initial.add(item.id));
    }
    return initial;
  });

  const expandedItems = externalExpandedItems ?? internalExpandedItems;

  const toggleItem = useCallback(
    (id: string) => {
      if (externalOnToggleItem) externalOnToggleItem(id);
      else
        setInternalExpandedItems((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });
    },
    [externalOnToggleItem],
  );

  const expandAll = useCallback(() => {
    const allCollapsible = new Set<string>();
    data.forEach((item) => item.isCollapsible && allCollapsible.add(item.id));
    if (externalExpandedItems) {
      allCollapsible.forEach((id) => {
        if (!expandedItems.has(id) && externalOnToggleItem)
          externalOnToggleItem(id);
      });
    } else setInternalExpandedItems(allCollapsible);
  }, [data, expandedItems, externalExpandedItems, externalOnToggleItem]);

  const collapseAll = useCallback(() => {
    if (externalExpandedItems) {
      expandedItems.forEach((id) => externalOnToggleItem?.(id));
    } else setInternalExpandedItems(new Set());
  }, [expandedItems, externalExpandedItems, externalOnToggleItem]);

  const childrenMap = useMemo(() => {
    const map = new Map<string | null, T[]>();
    data.forEach((item) => {
      if (!map.has(item.parentId)) map.set(item.parentId, []);
      map.get(item.parentId)!.push(item);
    });
    return map;
  }, [data]);

  const hasDescendants = useCallback(
    (itemId: string): boolean => (childrenMap.get(itemId) || []).length > 0,
    [childrenMap],
  );

  const dataWithMeta = useMemo((): TreeDataItemWithMeta<T>[] => {
    const dataMap = new Map(data.map((item) => [item.id, item]));
    const getAncestors = (item: T) => {
      const ancestors: T[] = [];
      let current = item.parentId;
      while (current) {
        const parent = dataMap.get(current);
        if (parent) {
          ancestors.unshift(parent);
          current = parent.parentId;
        } else break;
      }
      return ancestors;
    };
    const sortedData: T[] = [];
    const visited = new Set<string>();
    const traverseNode = (nodeId: string | null) => {
      const children = childrenMap.get(nodeId) || [];
      children.forEach((child) => {
        if (!visited.has(child.id)) {
          visited.add(child.id);
          sortedData.push(child);
          traverseNode(child.id);
        }
      });
    };
    traverseNode(null);
    return sortedData.map((item) => {
      const siblings = childrenMap.get(item.parentId) || [];
      const isLast =
        siblings.length > 0 && siblings[siblings.length - 1].id === item.id;
      const ancestors = getAncestors(item);
      return { ...item, indent: ancestors.length, isLast, ancestors };
    });
  }, [data, childrenMap]);

  const visibleData = useMemo(() => {
    // A row is hidden when any ancestor is collapsed. Every ancestor is by
    // definition a parent, so collapsibility follows from having children —
    // this keeps collapse working even when the data doesn't set the explicit
    // `isCollapsible` flag (e.g. the Waterfall's log rows).
    const isVisible = (item: TreeDataItemWithMeta<T>) =>
      item.ancestors.every((ancestor) => expandedItems.has(ancestor.id));
    return dataWithMeta.filter(isVisible);
  }, [dataWithMeta, expandedItems]);

  return {
    visibleData,
    expandedItems,
    toggleItem,
    expandAll,
    collapseAll,
    hasDescendants,
    dataWithMeta,
  };
}
