import type { IBufferLine } from "@xterm/xterm";
import { expect, it, vi } from "vitest";
import { visitKittyRow } from "./terminalKittyVirtual";

it("draws only contiguous RGB placeholders within the declared row", () => {
  const g = "\u{10eeee}";
  const chars = [
    g,
    g + "\u0305",
    g,
    g,
    "text",
    g,
    g + "\u030d",
    g,
    g,
    g + "\u030e",
    g + "\u0305",
    g + "\u0305",
    g + "\u0305",
  ];
  const line = {
    length: chars.length,
    getCell: (i: number, c = {}) =>
      Object.assign(c, {
        getChars: () => chars[i],
        getFgColor: () => (i === 8 ? 8 : 7),
        isFgRGB: () => i !== 10,
      }),
  } as unknown as IBufferLine;
  const tile = { canvas: {} as HTMLCanvasElement, columns: 2, rows: 2 };
  const draw = vi.fn();
  visitKittyRow(line, new Map([[7, tile]]), draw);
  expect(draw.mock.calls).toEqual([
    [tile, 1, 0, 2],
    [tile, 6, 1, 2],
    [tile, 11, 0, 1],
    [tile, 12, 0, 1],
  ]);
});
