// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CameraTile, WaterfallPlayer, WaterfallTimeline } from "./index";

let root: Root;
let panel: HTMLDivElement;
let overlay: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  panel = document.createElement("div");
  overlay = document.createElement("div");
  document.body.append(panel, overlay);
  root = createRoot(panel);
});

afterEach(() => {
  act(() => root.unmount());
  panel.remove();
  overlay.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const phases = [{ id: "approach", label: "Approach", start: 0 }];

it("keeps one working transport in the host while folding and switching views", () => {
  const onExpandedChange = vi.fn();
  const onTogglePlay = vi.fn();
  const onViewChange = vi.fn();
  const render = (expanded: boolean, transportHost: HTMLElement | null) => {
    act(() =>
      root.render(
        <WaterfallPlayer
          phases={phases}
          signals={[
            {
              id: "arm",
              part: "Arm",
              quantity: "Position",
              time: [0, 1],
              axes: [{ label: "X", measured: [0, 1] }],
            },
          ]}
          defaultView="timeline"
          playback={{
            currentTime: 0,
            duration: 1,
            playing: false,
            onTogglePlay,
            onSeek: vi.fn(),
          }}
          disclosure={{ expanded, onExpandedChange, scrubber: true }}
          transportHost={transportHost}
          onViewChange={onViewChange}
        />,
      ),
    );
  };

  render(true, overlay);
  expect(panel.querySelector("[data-media-transport]")).toBeNull();
  expect(overlay.querySelectorAll("[data-media-transport]")).toHaveLength(1);
  expect(overlay.querySelector(".wf-scrubber")).not.toBeNull();
  const toggle = overlay.querySelector<HTMLButtonElement>(
    '[aria-label="Collapse waterfall"]',
  )!;
  expect(panel.querySelector("[data-waterfall-panel]")).not.toBeNull();
  act(() => toggle.click());
  expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(false);

  render(false, overlay);
  expect(overlay.querySelector(".wf-scrubber")).not.toBeNull();
  act(() =>
    overlay
      .querySelector<HTMLButtonElement>('[data-transport-action="play"]')!
      .click(),
  );
  expect(onTogglePlay).toHaveBeenCalledOnce();
  act(() =>
    overlay.querySelector<HTMLButtonElement>('[aria-label="Curves"]')!.click(),
  );
  expect(onViewChange).toHaveBeenCalledExactlyOnceWith("curves");
  expect(onExpandedChange).toHaveBeenLastCalledWith(true);

  render(true, null);
  expect(overlay.childElementCount).toBe(0);
  expect(panel.querySelectorAll("[data-media-transport]")).toHaveLength(1);
});

it("keeps camera pinning independent of feed clicks and supports read-only feeds", () => {
  const onPinnedChange = vi.fn();
  const onFeedClick = vi.fn();
  const render = (pinned: boolean, readOnly = false) =>
    act(() =>
      root.render(
        <CameraTile
          label="Wrist"
          pinned={pinned}
          onPinnedChange={readOnly ? undefined : onPinnedChange}
          fit={readOnly ? "contain" : undefined}
        >
          <button onClick={onFeedClick}>Feed</button>
        </CameraTile>,
      ),
    );
  render(false);
  const toggle = panel.querySelector<HTMLButtonElement>(
    '[aria-label="Wrist frustum"]',
  )!;
  expect(panel.querySelector("[data-fit=cover]")).not.toBeNull();
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  act(() => toggle.click());
  expect(onPinnedChange).toHaveBeenCalledExactlyOnceWith(true);
  expect(onFeedClick).not.toHaveBeenCalled();
  render(true);
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  act(() => toggle.click());
  expect(onPinnedChange).toHaveBeenLastCalledWith(false);
  render(false, true);
  expect(panel.querySelector("[data-fit=contain]")).not.toBeNull();
  expect(panel.querySelector('[aria-label="Wrist frustum"]')).toBeNull();
});

it("keeps the ray visible when a preview is pinned, then clears it on unpin or unmount", () => {
  const ray = vi.fn();
  const render = (pinned: boolean) =>
    act(() =>
      root.render(
        <CameraTile
          label="Wrist"
          pinned={pinned}
          onRayVisibleChange={(visible) => ray(visible)}
        >
          <button>Feed</button>
        </CameraTile>,
      ),
    );
  render(false);
  const feed = panel.querySelector("button")!;
  const pointer = (type: string, pointerType = "mouse") =>
    act(() => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, "pointerType", { value: pointerType });
      feed.dispatchEvent(event);
    });
  pointer("pointerover", "touch");
  expect(ray).not.toHaveBeenCalled();
  pointer("pointerover");
  expect(ray).toHaveBeenCalledExactlyOnceWith(true);
  render(true);
  pointer("pointerout");
  expect(ray).toHaveBeenCalledTimes(1);
  render(false);
  expect(ray).toHaveBeenLastCalledWith(false);
  render(true);
  act(() => root.render(null));
  expect(ray.mock.calls).toEqual([[true], [false], [true], [false]]);
});

it("points edge wedges to the exact cursor and omits them when the badge is centered", () => {
  const width = 500;
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(width);
  const wedgeAt = (currentTime: number) => {
    act(() =>
      root.render(
        <WaterfallTimeline
          phases={phases}
          currentTime={currentTime}
          duration={100}
          onSeek={vi.fn()}
        />,
      ),
    );
    return panel.querySelector<SVGElement>('[data-slot="waterfall-wedge"]');
  };
  for (const time of [0, 1, 99, 100]) {
    const wedge = wedgeAt(time)!;
    const badge = wedge.parentElement!;
    expect(badge.dataset.slot).toBe("waterfall-readout");
    expect(wedge.dataset.side).toBe(time < 50 ? "left" : "right");
    const gap = 6 - (Math.min(time, 100 - time) / 100) * width;
    expect(Number(wedge.getAttribute("width"))).toBeCloseTo(gap + 1);
    expect(Number(wedge.getAttribute("height"))).toBe(12);
  }
  expect(wedgeAt(1.2)).toBeNull();
  expect(wedgeAt(3)).toBeNull();
  expect(wedgeAt(97)).toBeNull();
  expect(wedgeAt(50)).toBeNull();
});
