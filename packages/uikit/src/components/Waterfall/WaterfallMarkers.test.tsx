// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { Waterfall, type LogItemType } from "./index";

let root: Root;
let host: HTMLDivElement;
const seek = vi.fn();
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
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    fn(1);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  seek.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const topic = (id: string, eventTimes: readonly number[]): LogItemType => ({
  id,
  label: "/" + id,
  parentId: null,
  etype: "step",
  color: "yellow",
  eventTimes,
});
const get = (selector: string) => host.querySelector<HTMLElement>(selector)!;
const lane = (id: string) => get('[data-waterfall-events="' + id + '"]');
const ruler = () => get('[aria-label="Time in view"]');
const playhead = () => get('[data-slot="waterfall-playhead"]');
const span = () =>
  Number(ruler().getAttribute("aria-valuemax")) -
  Number(ruler().getAttribute("aria-valuemin"));
function render(logData: LogItemType[], temporalCursor = 2) {
  act(() =>
    root.render(
      <Waterfall
        logData={logData}
        getIcon={() => null}
        temporalCursor={temporalCursor}
        onTemporalCursorChange={seek}
        renderRowInsert={(_, { time }) => String(time)}
      />,
    ),
  );
}
function click(el: Element, clientX: number) {
  act(() => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX }));
  });
}
function key(el: Element, key: string) {
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
}
function search(value: string) {
  const input = get("input");
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

it("fits grouped instants and uses the same exact time for hover, seek and controlled playhead", () => {
  render([topic("qpos", Object.freeze([3, 1, 2, 2, NaN, Infinity]))]);
  expect(span()).toBeCloseTo(2.2);
  const row = lane("qpos");
  expect(row.querySelectorAll('[data-slot="timeline-event"]')).toHaveLength(3);
  expect(playhead().style.left).toBe("50%");
  vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
    left: 20,
    width: 800,
  } as DOMRect);
  act(() => {
    get("[data-waterfall-axis]").dispatchEvent(new MouseEvent("mouseenter"));
    row.dispatchEvent(
      new MouseEvent("mousemove", { clientX: 425, bubbles: true }),
    );
  });
  expect(get("[data-waterfall-insert]").textContent).toBe("2");
  click(row, 425);
  expect(seek).toHaveBeenCalledExactlyOnceWith(2);
  click(row, 220);
  expect(seek.mock.calls[1][0]).toBeCloseTo(1.45);
  expect(playhead().style.left).toBe("50%");
});

it("preserves the zoom and excludes filtered streams from ruler snapping", () => {
  render([topic("qpos", [1, 3]), topic("grip", [2])]);
  click(ruler(), 402);
  expect(seek).toHaveBeenCalledExactlyOnceWith(2);
  act(() => {
    lane("qpos").dispatchEvent(
      new WheelEvent("wheel", {
        shiftKey: true,
        bubbles: true,
        deltaY: -100,
        clientX: 400,
      }),
    );
  });
  expect(span()).toBeCloseTo(2);
  search("qpos");
  expect(lane("grip")).toBeNull();
  expect(span()).toBeCloseTo(2);
  click(ruler(), 402);
  expect(seek.mock.calls[1][0]).toBeCloseTo(2.005, 6);
  search("");
  expect(span()).toBeCloseTo(2);
  click(ruler(), 402);
  expect(seek.mock.calls[2]).toEqual([2]);
  expect(playhead().style.left).toBe("50%");
});

it("seeks a clicked diamond exactly and steps through hidden samples by keyboard", () => {
  const data = [topic("arm", [3, 2.001, 1, 2.002, 2, 2])];
  render(data);
  const row = lane("arm");
  const markers = row.querySelectorAll<HTMLElement>(
    '[data-slot="timeline-event"]',
  );
  expect(markers).toHaveLength(3);
  click(markers[1], 402);
  key(row, "Home");
  key(row, "End");
  key(row, "ArrowRight");
  render(data, 2.002);
  key(lane("arm"), "ArrowLeft");
  expect(seek.mock.calls).toEqual([[2], [1], [3], [2.001], [2.001]]);
  expect(lane("arm").getAttribute("aria-valuenow")).toBe("2.002");
});

it("bounds the number of DOM markers and ignores drag releases and out-of-view hits", () => {
  const data = [
    topic(
      "arm",
      Array.from({ length: 50001 }, (_, i) => i / 1000),
    ),
  ];
  render(data, 51);
  expect(
    host.querySelectorAll('[data-slot="timeline-event"]').length,
  ).toBeLessThan(80);
  expect(host.querySelectorAll("*").length).toBeLessThan(400);
  const row = lane("arm");
  act(() => {
    row.dispatchEvent(
      new MouseEvent("pointerdown", {
        bubbles: true,
        clientX: 50,
        clientY: 20,
      }),
    );
    row.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
        clientX: 50,
        clientY: 40,
        detail: 1,
      }),
    );
  });
  expect(seek).not.toHaveBeenCalled();
  render(data, 55);
  expect(playhead()).toBeNull();
});

it("keeps absolute time labels when a nearby whole-second tick disappears and marks uncontrolled rows", () => {
  act(() =>
    root.render(
      <Waterfall
        logData={[topic("arm", [0, 1.5, 2.2])]}
        getIcon={() => null}
      />,
    ),
  );
  expect(host.textContent).toContain("1.5s");
  expect(host.textContent).not.toContain("+500ms");
  click(lane("arm").querySelector('[data-time="1.5"]')!, 490);
  expect(host.textContent).toContain("T1");
});

it("leaves room for a plot and can label the cursor without floating controls", () => {
  act(() =>
    root.render(
      <Waterfall
        logData={[topic("scene", [0, 0.04, 0.12, 4])]}
        getIcon={() => null}
        panelWidth={750}
        minPlotWidth={280}
        maxPanelWidth={800}
        temporalCursor={0.12}
        onTemporalCursorChange={seek}
        formatPlayhead={(t) => t.toFixed(3) + "s"}
        showNavigation={false}
      />,
    ),
  );
  expect(get('[role="separator"]').getAttribute("aria-valuenow")).toBe("520");
  expect(get('[aria-label="Pan earlier"]')).toBeNull();
  expect(get('[data-slot="waterfall-readout"]').textContent).toBe("0.120s");
  expect(lane("scene").getAttribute("aria-valuetext")).toBe("0.120s");
  key(lane("scene"), "ArrowLeft");
  expect(seek).toHaveBeenCalledExactlyOnceWith(0.04);
});

it("chooses evenly spaced absolute labels for phone-sized plots", () => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(288);
  act(() =>
    root.render(
      <Waterfall
        logData={[topic("scene", [0, 0.04, 0.12, 4])]}
        getIcon={() => null}
        panelWidth={260}
        minPanelWidth={104}
        minPlotWidth={220}
      />,
    ),
  );
  const labels = host.querySelectorAll('[data-slot="waterfall-tick-label"]');
  expect([...labels].map((n) => n.textContent)).toEqual(["0s", "2s", "4s"]);
});

it("fits incoming events up to the first manual zoom, then preserves the inspected range", () => {
  render([topic("capture", [0])], 0);
  expect(span()).toBeCloseTo(1);
  render([topic("capture", [0, 2, 9])], 9);
  expect(span()).toBeCloseTo(9.9);
  expect(playhead()).not.toBeNull();
  expect(
    lane("capture").querySelectorAll('[data-slot="timeline-event"]'),
  ).toHaveLength(3);
  act(() => {
    lane("capture").dispatchEvent(
      new WheelEvent("wheel", {
        shiftKey: true,
        bubbles: true,
        deltaY: -100,
        clientX: 400,
      }),
    );
  });
  const zoomed = span();
  expect(zoomed).toBeLessThan(9.9);
  const start = ruler().getAttribute("aria-valuemin");
  render([topic("capture", [0, 2, 9, 17])], 17);
  expect(span()).toBeCloseTo(zoomed);
  expect(ruler().getAttribute("aria-valuemin")).toBe(start);
});

it("keeps the tree aligned for a blank search and fits subsecond streams", () => {
  act(() =>
    root.render(
      <Waterfall
        logData={[topic("robot", [0, 0.04, 0.12])]}
        getIcon={() => null}
        temporalCursor={0.12}
        onTemporalCursorChange={seek}
      />,
    ),
  );
  expect(span()).toBeCloseTo(0.132, 8);
  expect(
    lane("robot").querySelectorAll('[data-slot="timeline-event"]'),
  ).toHaveLength(3);
  search("  ");
  expect(get("input").getAttribute("value")).toBe("  ");
  expect(host.textContent).not.toContain("result");
  expect(lane("robot")).not.toBeNull();
  search("robot");
  expect(host.textContent).toContain("1 result");
});

it("leaves browser and system shortcuts to their owners", () => {
  render([topic("scene", [0, 1, 2])], 1);
  for (const node of [ruler(), lane("scene"), get('[role="separator"]')]) {
    for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
      const event = new KeyboardEvent("keydown", {
        key: "ArrowLeft",
        bubbles: true,
        cancelable: true,
        [modifier]: true,
      });
      act(() => {
        node.dispatchEvent(event);
      });
      expect(event.defaultPrevented).toBe(false);
    }
  }
  expect(seek).not.toHaveBeenCalled();
});

it("places a topic chevron after the name and opens children without seeking", () => {
  render([
    {...topic("gripper", [0,1,2]), isCollapsible: true},
    {...topic("width", [0,1,2]), parentId: "gripper"},
  ]);
  const toggle = get('button[aria-label="/gripper"]')
  expect(toggle.previousElementSibling?.textContent).toContain("/gripper")
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  key(toggle, 'ArrowLeft')
  expect(lane("width")).toBeNull()
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  key(toggle, 'ArrowRight')
  expect(lane("width")).toBeTruthy()
  expect(seek).not.toHaveBeenCalled()
})
