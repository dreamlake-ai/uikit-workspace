// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { createUserActions } from '../Waterfall/UserActions';
import { Timeline, type TimelineProps } from "./Timeline";
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});
function render(overrides: Partial<TimelineProps> = {}) {
  const props: TimelineProps = {
    value: 940,
    min: 940,
    max: 960,
    playing: false,
    onValueChange: vi.fn(),
    onPlayingChange: vi.fn(),
    ...overrides,
  };
  act(() => root.render(<Timeline {...props} />));
  return props;
}
const key = (el: Element, value: string) =>
  act(() => {
    el.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: value,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
const click = (label: string) =>
  act(() => {
    container
      .querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!
      .click();
  });
it("renders a paused first frame and exposes the formatted seek value", () => {
  render({ formatValue: (value) => `Frame ${value}` });
  expect(
    container.querySelector('[role="slider"]')!.getAttribute("aria-valuetext"),
  ).toBe("Frame 940");
  expect(container.querySelector("[data-timeline-readout]")!.textContent).toBe(
    "Frame 940 / Frame 960",
  );
  expect(
    container
      .querySelector('[aria-label="Play (Space)"]')!
      .getAttribute("aria-pressed"),
  ).toBe("false");
});
it("pauses on stepping and clamps at bounds", () => {
  const props = render({ value: 960, playing: true });
  key(container.querySelector("[data-timeline]")!, "ArrowRight");
  expect(props.onValueChange).toHaveBeenCalledWith(960);
  expect(props.onPlayingChange).toHaveBeenCalledWith(false);
  click("Go to start (Home)");
  expect(props.onValueChange).toHaveBeenLastCalledWith(940);
});
it("supports Home and End on the slider without a double callback", () => {
  const props = render();
  const slider = container.querySelector('[role="slider"]')!;
  key(slider, "End");
  expect(props.onValueChange).toHaveBeenCalledExactlyOnceWith(960);
  key(slider, "Home");
  expect(props.onValueChange).toHaveBeenLastCalledWith(940);
  key(slider, "ArrowRight");
  expect(props.onValueChange).toHaveBeenLastCalledWith(941);
});
it("does not hijack keyboard input outside its timeline", () => {
  const props = render({ pauseOnSeek: false });
  key(document.body, " ");
  expect(props.onPlayingChange).not.toHaveBeenCalled();
  key(container.querySelector("[data-timeline]")!, " ");
  expect(props.onPlayingChange).toHaveBeenCalledExactlyOnceWith(true);
  key(container.querySelector("[data-timeline]")!, "ArrowRight");
  expect(props.onValueChange).toHaveBeenCalledExactlyOnceWith(941);
  expect(props.onPlayingChange).toHaveBeenCalledTimes(1);
});
it.each([{ disabled: true }, { max: 940 }, { value: Number.NaN }, { step: 0 }])(
  "disables invalid or explicitly disabled input %j",
  (override) => {
    const props = render(override);
    key(container.querySelector("[data-timeline]")!, " ");
    expect(props.onPlayingChange).not.toHaveBeenCalled();
    expect(
      [...container.querySelectorAll("button")].every(
        (button) => button.disabled,
      ),
    ).toBe(true);
    expect(
      container.querySelector('[role="slider"]')!.getAttribute("tabindex"),
    ).toBe("-1");
  },
);

it("selects playback speed from a popover", () => {
  const change = vi.fn();
  render({
    playbackRate: 1,
    onPlaybackRateChange: change,
    playbackRates: [0.5, 1, 2],
  });
  click("Playback speed");
  const choice = [...document.querySelectorAll("button")].find(
    (button) => button.textContent === "2×",
  )!;
  act(() => choice.click());
  expect(change).toHaveBeenCalledExactlyOnceWith(2);
});

it("positions segments on the source frame range and preserves seek behavior", () => {
  const segments = [
    { id: "reach", label: "Reach", start: 940 },
    { id: "lift", label: "Lift", start: 950 },
  ];
  const props = render({ playing: true, segments, value: 950 });
  const lift = container.querySelector<HTMLElement>(
    '[data-transport-segment="lift"]',
  )!;
  expect(lift.style.left).toBe("50%");
  expect(lift.style.width).toBe("50%");
  expect(lift.getAttribute("aria-current")).toBe("step");
  click("Lift");
  expect(props.onValueChange).toHaveBeenCalledExactlyOnceWith(950);
  expect(props.onPlayingChange).toHaveBeenCalledExactlyOnceWith(false);
  const custom = render({
    segments,
    activeSegmentId: null,
    onSegmentSelect: vi.fn(),
  });
  expect(container.querySelector('[aria-current="step"]')).toBeNull();
  click("Lift");
  expect(custom.onSegmentSelect).toHaveBeenCalledWith(segments[1]);
  expect(custom.onValueChange).not.toHaveBeenCalled();
  expect(custom.onPlayingChange).not.toHaveBeenCalled();
  render({ segments, disabled: true, onSegmentSelect: custom.onSegmentSelect });
  click("Reach");
  expect(custom.onSegmentSelect).toHaveBeenCalledTimes(1);
});

it("keeps the source frame on the shared ruler when the first frame is nonzero", () => {
  const props = render({
    value: 950,
    formatValue: (n) => `Frame ${n}`,
    segments: [{ id: "lift", label: "Lift", start: 940 }],
  });
  const ruler = container.querySelector("[data-time-ruler]")!;
  expect(ruler.getAttribute("aria-valuemin")).toBe("940");
  expect(ruler.getAttribute("aria-valuemax")).toBe("960");
  expect(ruler.querySelector("[data-slot=waterfall-readout]")!.textContent).toBe("Frame 950");
  const track = container.querySelector<HTMLElement>(".wf-surface")!;
  expect(track.style.getPropertyValue("--wf-position")).toBe("50%");
  key(ruler, "ArrowRight");
  expect(props.onValueChange).toHaveBeenCalledExactlyOnceWith(951);
  key(ruler, "Home");
  key(ruler, "End");
  expect(props.onValueChange).toHaveBeenNthCalledWith(2, 940);
  expect(props.onValueChange).toHaveBeenNthCalledWith(3, 960);
  expect(props.onValueChange).toHaveBeenCalledTimes(3);
});

it("reserves trailing room for one segment without changing the playback clock", () => {
  const props = render({
    timelinePadding: "60%",
    segments: [{ id: "first", label: "First", start: 940 }],
  });
  const rail = container.querySelector<HTMLElement>(".wf-window")!;
  expect(rail.style.paddingInlineEnd).toBe("60%");
  expect(rail.querySelector("[role=slider]")!.getAttribute("aria-valuemax")).toBe("960");
  click("Go to end (End)");
  expect(props.onValueChange).toHaveBeenCalledWith(960);
  render({
    segments: [
      { id: "first", label: "First", start: 940 },
      { id: "second", label: "Second", start: 950 },
    ],
  });
  expect(rail.style.paddingInlineEnd).toBe("");
  expect(rail.querySelector<HTMLElement>("[data-transport-segment]")!.style.width).toBe("50%");
});

it("keeps the source labels and per-block state when rendering custom content", () => {
  const renderSegment = vi.fn((s: {label:string}, state: {index:number}) => "Step " + (state.index + 1));
  const props=render({
    value: 950, blockPalette: "outline", renderSegment,
    segments: [{id:"one", label:"Reach", start:940},{id:"two", label:"Lift", start:945}],
  });
  expect(container.querySelector('[data-block-palette="outline"]')).toBeTruthy();
  const block=container.querySelector<HTMLButtonElement>('[data-transport-segment="two"]')!;
  expect(block.textContent).toBe("Step 2");
  expect(block.getAttribute("aria-label")).toBe("Lift");
  expect(renderSegment).toHaveBeenCalledWith(expect.objectContaining({id:"two"}),
    expect.objectContaining({active:true, index:1, progress:1/3}));
  act(()=>block.click());
  expect(props.onValueChange).toHaveBeenCalledWith(945);
});

it("puts inputs above blocks and preserves the clock on an action-only timeline", () => {
  const userActions = createUserActions();
  userActions.record(945, "Pinch");
  render({userActions,segments:[{id:"lift",label:"Lift",start:940}]});
  const rows=container.querySelectorAll('[data-user-actions],.wf-phases');
  expect(rows[0].hasAttribute("data-user-actions")).toBe(true);
  expect(rows[1].className).toBe("wf-phases");
  expect(container.querySelector('[data-block-palette="brand"]')).toBeTruthy();
  render({userActions});
  expect(container.querySelector("[data-user-actions]")).toBeTruthy();
  expect(container.querySelector("[data-time-ruler]")?.getAttribute("aria-valuemin")).toBe("940");
});
