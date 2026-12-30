import { useRef } from "react";
import type { TreeDataItem, TreeDataItemWithMeta } from "./types";

/** True when two rows draw the same. Ancestors compare by id: a row shows nothing else of them. */
export function sameRow<T extends TreeDataItem>(
  a: TreeDataItemWithMeta<T>,
  b: TreeDataItemWithMeta<T>,
): boolean {
  if (a === b) return true;
  const keys = Object.keys(a) as (keyof typeof a)[];
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => {
    if (key !== "ancestors") return Object.is(a[key], b[key]);
    const [x, y] = [a.ancestors ?? [], b.ancestors ?? []];
    return x.length === y.length && x.every((row, i) => row.id === y[i].id);
  });
}

/** A live log arrives as new objects each time. Keep the object of every row that did not
 *  change, and the array if none did, so that `memo` can skip them. */
export function useSameRows<T extends TreeDataItem>(
  rows: TreeDataItemWithMeta<T>[],
): TreeDataItemWithMeta<T>[] {
  const last = useRef(rows);
  if (last.current === rows) return rows;
  const old = new Map(last.current.map((row) => [row.id, row]));
  const next = rows.map((row) => {
    const before = old.get(row.id);
    return before && sameRow(before, row) ? before : row;
  });
  const same =
    next.length === last.current.length &&
    next.every((row, i) => row === last.current[i]);
  if (!same) last.current = next;
  return last.current;
}
