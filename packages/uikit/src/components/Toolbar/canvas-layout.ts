export const corners = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
] as const;
export type Corner = (typeof corners)[number];
export type CanvasLayout = Record<Corner, string[][]>;
export type Box = { width: number; height: number };
export type Rect = Box & { x: number; y: number };
export type Slot = {
  corner: Corner;
  row: number;
  col: number;
  axis: "row" | "column";
};
export type Block = { id: string; corner: Corner; axis?: "row" | "column" };
export type Positions = Map<string, Rect>;

function blank(): CanvasLayout {
  return {
    "top-left": [],
    "top-right": [],
    "bottom-left": [],
    "bottom-right": [],
  };
}

// Stored layouts never supply content. Discard missing and duplicate IDs, then
// place new blocks at their default corners. Row and column zero touch the walls.
export function restore(items: Block[], saved?: unknown): CanvasLayout {
  const out = blank();
  const pending = new Set(items.map((item) => item.id));
  for (const corner of corners) {
    const rows = (saved as Partial<CanvasLayout> | null)?.[corner];
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (!Array.isArray(row)) continue;
      const valid = row.filter(
        (id) => typeof id === "string" && pending.delete(id),
      );
      // Leading empty cells align a new column with the block above it.
      const offset = Math.min(
        row.findIndex(Boolean),
        (out[corner].at(-1)?.length ?? 1) - 1,
      );
      if (valid.length)
        out[corner].push([...Array(Math.max(0, offset)).fill(""), ...valid]);
    }
  }
  for (const { id, corner, axis } of items) {
    if (!pending.delete(id)) continue;
    const rows = out[corner];
    if (!rows.length || axis === "column") rows.push([id]);
    else rows[0].push(id);
  }
  return out;
}

export function without(layout: CanvasLayout, id: string) {
  const next = blank();
  for (const c of corners)
    next[c] = layout[c]
      .map((r) => r.filter((k) => k !== id))
      .filter((r) => r.some(Boolean));
  return next;
}

export function insert(layout: CanvasLayout, id: string, slot: Slot) {
  const { corner, row, col, axis } = slot;
  const rows = layout[corner].map((r) => [...r]);
  if (axis === "column" || !rows.length)
    rows.splice(row, 0, [...Array(col).fill(""), id]);
  else rows[row].splice(col, 0, id);
  return { ...layout, [corner]: rows };
}

export const gap = 8;

// Measure from each wall independently. A narrow viewport wraps a row but
// never mutates the saved placement. A conflicting drop is not a target.
export function place(
  layout: CanvasLayout,
  sizes: Map<string, Box>,
  bounds: Box,
) {
  const positions: Positions = new Map();
  const { width, height } = bounds;
  for (const corner of corners) {
    const right = corner.endsWith("right"),
      bottom = corner.startsWith("bottom");
    let y = 0;
    const columns: number[] = [];
    for (const row of layout[corner]) {
      let x = columns[row.findIndex(Boolean)] ?? 0,
        line = 0;
      for (const [col, id] of row.entries()) {
        if (!id) continue;
        const size = sizes.get(id);
        if (!size || size.width > width) return;
        if (x + size.width > width) {
          if (line) y += line + gap;
          line = x = 0;
        }
        columns[col] = x;
        const rect = {
          ...size,
          x: right ? width - x - size.width : x,
          y: bottom ? height - y - size.height : y,
        };
        if (y + size.height > height) return;
        for (const r of positions.values()) {
          if (
            rect.x < r.x + r.width + gap &&
            rect.x + rect.width + gap > r.x &&
            rect.y < r.y + r.height + gap &&
            rect.y + rect.height + gap > r.y
          )
            return;
        }
        positions.set(id, rect);
        line = Math.max(line, size.height);
        x += size.width + gap;
      }
      y += line + gap;
    }
  }
  return positions;
}

export type Target = {
  slot: Slot;
  layout: CanvasLayout;
  rect: Rect;
  label: string;
};

export function targets(
  layout: CanvasLayout,
  id: string,
  sizes: Map<string, Box>,
  bounds: Box,
) {
  const rest = without(layout, id),
    choices: Target[] = [];
  const add = (slot: Slot) => {
    const next = insert(rest, id, slot),
      rect = place(next, sizes, bounds)?.get(id);
    if (
      !rect ||
      choices.some((t) => t.rect.x === rect.x && t.rect.y === rect.y)
    )
      return;
    const { corner, row, col } = slot;
    choices.push({
      slot,
      layout: next,
      rect,
      label: `${corner.replace("-", " ")}, row ${row + 1}, position ${col + 1}`,
    });
  };
  for (const corner of corners) {
    add({ corner, row: 0, col: 0, axis: "row" });
    rest[corner].forEach((r, row) => {
      r.forEach((item, col) => {
        if (!item) return;
        add({ corner, row, col: col + 1, axis: "row" });
        add({ corner, row: row + 1, col, axis: "column" });
      });
    });
  }
  return choices;
}
