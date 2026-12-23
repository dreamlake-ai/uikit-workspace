// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MediaTransport, TransportSegments } from "./index";

const segments = [
  { id: "last", label: "Finish up", start: 7, shortLabel: "End" },
  { id: "first", label: "Reach", start: 0, end: 3 },
  { id: "middle", label: "Grasp", start: 5, end: 9 },
];
let root: Root;
let div: HTMLDivElement;
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  div = document.createElement("div");
  document.body.append(div);
  root = createRoot(div);
});
afterEach(() => {
  act(() => root.unmount());
  div.remove();
});
const steps = () => [
  ...div.querySelectorAll<HTMLElement>("[data-transport-segment]"),
];
const active = () =>
  div
    .querySelector('[aria-current="step"]')
    ?.getAttribute("data-transport-segment");

it("fits the duration, preserves gaps, clips overlaps and does not reorder input", () => {
  const render = (currentTime: number, activeId?: string | null) =>
    act(() =>
      root.render(
        <TransportSegments
          segments={segments}
          duration={10}
          currentTime={currentTime}
          activeId={activeId}
        />,
      ),
    );
  render(4);
  expect(active()).toBeUndefined();
  expect(steps().map((s) => [s.style.left, s.style.width])).toEqual([
    ["0%", "30%"],
    ["50%", "20%"],
    ["70%", "30%"],
  ]);
  expect(segments[0].id).toBe("last");
  expect(div.querySelector("button")).toBeNull();
  render(6);
  expect(active()).toBe("middle");
  expect(steps()[1].style.getPropertyValue("--segment-progress")).toBe("0.5");
  render(7);
  expect(active()).toBe("last");
  render(10);
  expect(active()).toBe("last");
  render(1, "last");
  expect(active()).toBe("last");
  render(1, null);
  expect(active()).toBeUndefined();
});

it("uses the seek callback by default, supports an action callback, and respects disabled", () => {
  const seek = vi.fn(),
    action = vi.fn();
  const render = (handle: boolean, disabled = false) =>
    act(() =>
      root.render(
        <MediaTransport
          playing={false}
          onTogglePlay={vi.fn()}
          disabled={disabled}
          timeline={{
            currentTime: 1,
            duration: 10,
            onSeek: seek,
            segments,
            onSegmentSelect: handle ? action : undefined,
          }}
        />,
      ),
    );
  render(false);
  expect(
    div.querySelector("[data-transport-rail] [role=slider]"),
  ).not.toBeNull();
  expect(steps()[2].getAttribute("aria-label")).toBe("Finish up");
  act(() => steps()[1].click());
  expect(seek).toHaveBeenCalledWith(5);
  render(true);
  act(() => steps()[2].click());
  expect(action).toHaveBeenCalledWith(segments[0]);
  expect(seek).toHaveBeenCalledTimes(1);
  render(true, true);
  act(() => steps()[0].click());
  expect(action).toHaveBeenCalledTimes(1);
});

it("skips invalid intervals, allows a disabled interval and handles unloaded timelines", () => {
  const action = vi.fn();
  act(() =>
    root.render(
      <TransportSegments
        currentTime={NaN}
        duration={10}
        segments={[
          ...[NaN, Infinity, -1, 12].map((start, i) => ({
            id: String(i),
            label: "skip",
            start,
          })),
          { id: "bad-end", label: "skip", start: 2, end: 1 },
          { id: "disabled", label: "Disabled", start: 1, disabled: true },
        ]}
        onSelect={action}
      />,
    ),
  );
  expect(steps()).toHaveLength(1);
  act(() => steps()[0].click());
  expect(action).not.toHaveBeenCalled();
  act(() =>
    root.render(
      <TransportSegments currentTime={0} duration={0} segments={segments} />,
    ),
  );
  expect(div.childElementCount).toBe(0);
});
