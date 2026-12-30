// @vitest-environment jsdom
/** The Waterfall stays quiet: what the pointer or a clock changes must not render every row. */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Waterfall, type LogItemType } from "./index";

let root: Root;
let host: HTMLDivElement;
/** Runs once for each render of a row in the list. */
const getIcon = vi.fn(() => null);
const log = (now: number): LogItemType[] =>
  Array.from({ length: 20 }, (_, i) => ({
    id: `r${i}`,
    parentId: i % 5 ? `r${i - (i % 5)}` : null,
    label: `Row ${i}`,
    etype: "task",
    startTime: i,
    // The last one still runs.
    duration: i === 19 ? now - i : 2,
  }));
// A new function each time, as many hosts do.
const draw = (rows: LogItemType[]) =>
  act(() =>
    root.render(
      <Waterfall
        logData={rows}
        getIcon={getIcon}
        formatRowLabel={(text) => text}
      />,
    ),
  );

beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "requestAnimationFrame",
    (fn: FrameRequestCallback) => (fn(1), 1),
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  draw(log(30));
  getIcon.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("renders no row while the pointer moves along the axis", () => {
  const axis = host.querySelector("[data-waterfall-axis]")!;
  act(() => {
    axis.dispatchEvent(new MouseEvent("mouseenter"));
  });
  for (let x = 0; x < 50; x++)
    act(() => {
      axis.dispatchEvent(new MouseEvent("mousemove", { clientX: x * 10 }));
    });
  expect(host.querySelector('[data-slot="waterfall-readout"]')).not.toBeNull();
  expect(getIcon).not.toHaveBeenCalled();
});

it("renders only the rows that a hover changes", () => {
  const rows = host.querySelectorAll("[data-tree-row]");
  // A row without children, so the block is one row.
  act(() => {
    rows[7].dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
  });
  expect(rows[7].className).toContain("bg-uikit-tree-hover");
  expect(getIcon).toHaveBeenCalledTimes(1);
});

it("renders only the row that a live log changes", () => {
  draw(log(31));
  expect(getIcon).toHaveBeenCalledTimes(1);
  const insert = vi.fn(() => <b />);
  const show = (now: number) =>
    act(() =>
      root.render(
        <Waterfall
          logData={log(now)}
          getIcon={getIcon}
          renderRowInsert={insert}
        />,
      ),
    );
  show(31);
  expect(insert).toHaveBeenCalledTimes(20);
  show(32);
  expect(insert).toHaveBeenCalledTimes(21);
});

it("gives an insert that reads the time each new time", () => {
  const times: number[] = [];
  const reader = (_: unknown, { time }: { time: number | null }) => (
    <i>{time}</i>
  );
  const show = (cursor: number) =>
    act(() =>
      root.render(
        <Waterfall
          logData={log(30)}
          getIcon={getIcon}
          temporalCursor={cursor}
          renderRowInsert={reader}
        />,
      ),
    );
  for (const cursor of [3, 4, 5]) {
    show(cursor);
    times.push(
      Number(host.querySelector("[data-waterfall-insert]")!.textContent),
    );
  }
  expect(times).toEqual([3, 4, 5]);
});

it("shows a new row, and the new corner of the row before it", () => {
  draw([
    ...log(30),
    { ...log(30)[19], id: "r20", label: "Row 20", parentId: "r15" },
  ]);
  expect(host.querySelectorAll("[data-tree-row]")).toHaveLength(21);
});
