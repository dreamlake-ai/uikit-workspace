import { describe, expect, it } from "vitest";
import {
  corners,
  insert,
  place,
  restore,
  targets,
  without,
} from "./canvas-layout";

const bounds = { width: 768, height: 400 };
const sizes = new Map(
  ["a", "b", "c", "d"].map((key, i) => [
    key,
    { width: 100 + i * 5, height: 30 },
  ]),
);
describe.each(corners)("docking from %s", (corner) => {
  const items = [...sizes.keys()].map((id) => ({ id, corner }));
  it("adds inward neighbors on both axes, including insertion and removal", () => {
    const initial = restore(items);
    const choices = targets(initial, "d", sizes, bounds).filter(
      (t) => t.slot.corner === corner,
    );
    const row = choices.find((c) => c.slot.col === 1)!;
    expect(row.layout[corner]).toEqual([["a", "d", "b", "c"]]);
    const belowSecond = choices.find(
      (c) => c.slot.row === 1 && c.slot.col === 1,
    )!;
    expect(belowSecond.rect.x).toBe(row.rect.x);
    expect(restore(items, belowSecond.layout)).toEqual(belowSecond.layout);
    const vertical = choices.find((c) => c.slot.row === 1)!;
    expect(vertical.layout[corner]).toEqual([["a", "b", "c"], ["d"]]);
    expect(vertical.rect.y).toBe(corner.startsWith("top") ? 38 : 332);
    expect(row.rect.x).toBe(corner.endsWith("left") ? 108 : 545);
    const next = insert(without(vertical.layout, "b"), "b", {
      corner,
      row: 2,
      col: 0,
      axis: "column",
    });
    expect(next[corner]).toEqual([["a", "c"], ["d"], ["b"]]);
    expect(without(next, "d")[corner]).toEqual([["a", "c"], ["b"]]);
    expect(initial[corner]).toEqual([["a", "b", "c", "d"]]);
  });
  it("wraps without rewriting the wide layout and rejects overflow", () => {
    const layout = restore(items);
    expect(place(layout, sizes, { width: 180, height: 152 })?.size).toBe(4);
    expect(place(layout, sizes, { width: 180, height: 130 })).toBeUndefined();
    expect(place(layout, sizes, bounds)?.get("a")?.y).toBe(
      place(layout, sizes, bounds)?.get("d")?.y,
    );
  });
});
it("restores known IDs once, adds new content, and refuses overlapping corners", () => {
  const layout = restore(
    [
      { id: "a", corner: "top-left" },
      { id: "b", corner: "top-right" },
    ],
    { "top-left": [["a", "unknown", "a"], null], "bottom-right": "b" },
  );
  expect(layout["top-left"]).toEqual([["a"]]);
  expect(layout["top-right"]).toEqual([["b"]]);
  expect(place(layout, sizes, { width: 210, height: 190 })).toBeUndefined();
});
