// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  Waterfall,
  createUserActions,
  WaterfallCurves,
  WaterfallTimeline,
  sampleSpan,
  type WaterfallPlayerProps,
  type WaterfallSignal,
} from "./index";
import {
  nearestSample,
  sharedTopicPath,
  signalScales,
  signalPath,
} from "./signals";
import { matchSignalNode, signalTree } from "./signalTree";
import { layoutRuler, minorTicks } from "./rulerLayout";
import { rulerTicks } from "../MediaTransport/usePlayhead";

const topic = "/observations/ee_pose_follower_left_abs_se3";
const targetTopic = topic.replace("follower", "leader");
const row: WaterfallSignal = {
  id: "left",
  part: "Left",
  quantity: "Position",
  topic,
  targetTopic,
  unit: "mm",
  precision: 0,
  time: [0, 1, 2],
  axes: [
    { label: "X", measured: [0, 25, 50], target: [5, 35, 68] },
    { label: "Y", measured: [1, 28, 32], target: [1, 30, 33] },
    { label: "Z", measured: [10, 20, 30], target: [12, 22, 32] },
  ],
};
const rows = [
  row,
  {
    ...row,
    id: "rotation",
    quantity: "Quaternion",
    unit: undefined,
    axes: [...row.axes, { label: "W", measured: [0, 1, 1] }],
  },
];
const phases = [
  { id: "reach", label: "Reach", start: 0 },
  { id: "lift", label: "Lift", start: 1 },
];
let root: Root;
let el: HTMLDivElement;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  el = document.createElement("div");
  document.body.append(el);
  root = createRoot(el);
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});
const render = (props: Partial<WaterfallPlayerProps> = {}) => {
  const playback = {
    playing: false,
    onTogglePlay: vi.fn(),
    currentTime: 1,
    duration: 2,
    onSeek: vi.fn(),
    step: 0.1,
    ...props.playback,
  };
  act(() =>
    root.render(
      <Waterfall
        signals={rows}
        phases={phases}
        {...props}
        playback={playback}
      />,
    ),
  );
  return playback;
};
const $ = (selector: string) => el.querySelector<HTMLElement>(selector)!;
const click = (name: string) =>
  act(() => $('[aria-label="' + name + '"]').click());
const values = () =>
  [...el.querySelectorAll(".wf-reading")].map((r) =>
    r.querySelector(".np-measured")?.textContent?.trim(),
  );
const key = (value: string) =>
  act(() => {
    $("[role=slider]").dispatchEvent(
      new KeyboardEvent("keydown", {
        key: value,
        bubbles: true,
        cancelable: true,
      }),
    );
  });

it("keeps disclosure after the topic and outside the axis picker and value columns", () => {
  render({
    groups: [{ id: "tools", label: "Tools" }],
    signals: [{ ...row, parentId: "tools" }],
  });
  for (const name of ["Tools", "Left · Position"]) {
    const button = $('button[aria-label="' + name + '"]');
    expect(button.parentElement?.querySelector(".wf-name")).not.toBeNull();
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button.querySelector("select, .wf-reading")).toBeNull();
  }
  act(() => $('button[aria-label="Left · Position"]').click());
  expect(el.querySelectorAll("[data-axis-label] .wf-disclosure")).toHaveLength(
    0,
  );
  expect(
    el.querySelectorAll("[data-axis-label] [data-tree-elbow]"),
  ).toHaveLength(3);
  expect(
    el.querySelectorAll("[data-axis-label] [data-tree-trunk]"),
  ).toHaveLength(2);
});
it.each([true, false])(
  "sends Left and Right to the source step when expanded is %s",
  (expanded) => {
    const onStep = vi.fn();
    const onSeek = vi.fn();
    render({
      playback: {
        currentTime: 0.04,
        playing: false,
        onTogglePlay: vi.fn(),
        duration: 1.67,
        step: 0.001,
        onStep,
        onSeek,
      },
      disclosure: { expanded, onExpandedChange: vi.fn(), scrubber: true },
    });
    key("ArrowRight");
    key("ArrowLeft");
    expect(onStep.mock.calls).toEqual([[1], [-1]]);
    expect(onSeek).not.toHaveBeenCalled();
    key("ArrowUp");
    expect(onSeek).toHaveBeenCalledExactlyOnceWith(0.041);
  },
);

it("keeps different quantities in distinct rows even for one pose topic", () => {
  render();
  expect(el.querySelectorAll("[data-waterfall-track]")).toHaveLength(2);
  expect(
    el.querySelectorAll('[data-waterfall-row="left"] [data-axis]'),
  ).toHaveLength(3);
  expect(
    el.querySelectorAll('[data-waterfall-row="rotation"] [data-axis]'),
  ).toHaveLength(4);
  expect(el.querySelector("[data-transport-segment]")).toBeNull();
  expect($("[data-waterfall-label]").getAttribute("title")).toContain(
    targetTopic,
  );
  expect($("[data-waterfall-prefix]")).not.toBeNull();
  expect($("[data-waterfall-header] .wf-prefix")).toBeNull();
  expect($(".wf-head").contains($('[aria-label="Search topics"]'))).toBe(true);
  expect($(".wf-head").contains($(".np-head"))).toBe(true);
  expect(
    $("[data-media-transport]").compareDocumentPosition(
      $("[data-waterfall-axis]"),
    ) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(el.querySelectorAll("[role=slider]")).toHaveLength(1);
});

it("keeps clock, axis and height on a round trip with mutually exclusive views", () => {
  const p = render();
  const pick = $("select") as HTMLSelectElement;
  expect(values()[0]).toContain("25");
  act(() => {
    pick.value = "Y";
    pick.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(values()[0]).toContain("28");
  click("Taller curves");
  click("Timeline");
  expect(
    el.querySelectorAll("[data-waterfall-track], [data-waterfall-insert]"),
  ).toHaveLength(0);
  expect(el.querySelectorAll("[data-transport-segment]")).toHaveLength(2);
  expect($("[aria-current=step]").textContent).toBe("Lift");
  click("Curves");
  expect(p.onSeek).not.toHaveBeenCalled();
  expect(p.onTogglePlay).not.toHaveBeenCalled();
  expect(values()[0]).toContain("28");
  expect($("[data-waterfall-player]").dataset.tall).toBe("true");
  click("Show readings");
  expect(values()).toEqual([]);
  expect(el.querySelectorAll("[data-axis]")).toHaveLength(7);
});

it("seeks on the ruler, handles steps on the same clock and does not double-handle keys", () => {
  const p = render();
  key("End");
  key("ArrowRight");
  key("ArrowLeft");
  key("Home");
  key(" ");
  expect(vi.mocked(p.onSeek).mock.calls).toEqual([[2], [1.1], [0.9], [0]]);
  expect(p.onTogglePlay).toHaveBeenCalledTimes(1);
  click("Timeline");
  click("Lift");
  expect(p.onSeek).toHaveBeenLastCalledWith(1);
});
it("lets a simulation run a single action and disables the whole ruler while loading", () => {
  const run = vi.fn();
  const p = render({ signals: [], onPhaseSelect: run });
  expect(el.querySelector(".wf-switch")).toBeNull();
  click("Lift");
  expect(run).toHaveBeenCalledWith(phases[1]);
  expect(p.onSeek).not.toHaveBeenCalled();
  render({ signals: [], onPhaseSelect: run, playback: { ...p, duration: 0 } });
  expect($("[role=slider]").getAttribute("aria-disabled")).toBe("true");
  key("ArrowLeft");
  expect(p.onSeek).not.toHaveBeenCalled();
});
it("keeps inspection independent from running an action", () => {
  const run = vi.fn();
  const p = render({ defaultView: "timeline", onPhaseSelect: run });
  key("ArrowRight");
  expect(p.onSeek).toHaveBeenCalledExactlyOnceWith(1.1);
  click("Curves");
  expect($('input[aria-label="Search topics"]')).toBeTruthy();
  typeSearch("position");
  click("Clear filter");
  click("Timeline");
  expect(run).not.toHaveBeenCalled();
  expect(p.onTogglePlay).not.toHaveBeenCalled();
  click("Lift");
  expect(run).toHaveBeenCalledExactlyOnceWith(phases[1]);
  expect(p.onSeek).toHaveBeenCalledTimes(1);
});

it("scrubs a folded recording without opening the plot or running an action", () => {
  const change = vi.fn();
  const run = vi.fn();
  const p = render({
    disclosure: { expanded: false, onExpandedChange: change, scrubber: true },
    onPhaseSelect: run,
  });
  const slider = $("[data-slot=media-scrubber] [role=slider]");
  expect(slider.getAttribute("aria-valuenow")).toBe("1");
  key("ArrowRight");
  expect(p.onSeek).toHaveBeenCalledExactlyOnceWith(1.1);
  expect(change).not.toHaveBeenCalled();
  expect(run).not.toHaveBeenCalled();
  expect(p.onTogglePlay).not.toHaveBeenCalled();
});

it("displays empty data without fabricated readings or phases", () => {
  render({ signals: [], phases: [] });
  expect($("[role=status]").textContent).toBe("No samples");
  render({
    signals: [{ ...row, time: [], axes: [{ label: "X", measured: [] }] }],
  });
  expect(values()[0]).toContain("–");
  expect(el.querySelector(".wf-point")).toBeNull();
});

it("searches the complete measurement and command paths independent of display labels", () => {
  expect(sharedTopicPath(rows)).toBe("/observations/");
  expect(sharedTopicPath([...rows, { ...row, topic: "unrelated" }])).toBe("");
  const [node] = signalTree([row], []);
  const matches = (query: string) =>
    matchSignalNode(node, { query, regex: null, isCaseSensitive: false });
  expect(matches(targetTopic)).toBe(true);
  expect(matches("POSITION left")).toBe(true);
  expect(matches("position right")).toBe(false);
  expect(matches("[")).toBe(false);
});
it("uses sample times, shares bounds and leaves gaps", () => {
  expect(nearestSample([0, 1, 1.4], 1.3)).toBe(2);
  expect(nearestSample([0, 1, 1.4], 1.5)).toBe(-1);
  expect(nearestSample([], 0.1)).toBe(-1);
  expect(signalScales([row], []).get(row.id)?.range).toEqual([0, 68]);
  expect(
    signalScales([{ ...row, range: [-20, 60] }], []).get(row.id)?.range,
  ).toEqual([-20, 60]);
  expect(signalPath([0, 1, 2, 3], [0, 1, NaN, 2], [0, 3], [0, 2])).toBe(
    "M0 100L333.33 50M1000 0",
  );
});
it("preserves a one-sample force spike during reduction", () => {
  const time = Array.from({ length: 20001 }, (_, i) => i / 20000);
  const path = signalPath(
    time,
    time.map((_, i) => (i === 4651 ? 50 : 0)),
    [0, 1],
    [0, 50],
  );
  expect(path).toContain("232.55 0");
  expect(path.split("L").length).toBeLessThan(2500);
});
it("keeps the endpoints and uses whole frame ticks when stepping by one", () => {
  expect(rulerTicks(0, 400)).toEqual([0]);
  expect(rulerTicks(2, 600, 1)).toEqual([0, 1, 2]);
  expect(rulerTicks(20, 548, 1, 3, true)).toEqual([0, 5, 10, 15, 20]);
  expect(rulerTicks(20, 548, 1, 3)).toContain(2.5);
  expect(rulerTicks(10, 140)).toEqual([0, 5, 10]);
  expect(rulerTicks(10, 294, 0.01, 12)).toEqual([0, 5, 10]);
  expect(rulerTicks(10, 100, 0.01, 12)).toEqual([0]);
});
const branch = [{ id: "joints", label: "Joints", defaultExpanded: false }];
function joint(id: string, value: number): WaterfallSignal {
  return {
    id,
    quantity: id,
    part: "Arm",
    parentId: "joints",
    unit: "rad",
    time: [0, 1],
    axes: [{ label: id, measured: [0, value], target: [0, value * 2] }],
  };
}
function typeSearch(value: string) {
  const input = $('input[aria-label="Search topics"]') as HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const tracks = () => [
  ...el.querySelectorAll<HTMLElement>("[data-waterfall-track]"),
];
const ranges = () =>
  tracks().map((x) => [Number(x.dataset.yMin), Number(x.dataset.yMax)]);

it("unfolds each vector in place and keeps all axes on its original domain", () => {
  const p = render({ signals: [row] });
  const button = $('button[aria-label="Left · Position"]');
  const parentKey = vi.fn();
  el.addEventListener("keydown", parentKey);
  const arrow = (key: string) =>
    act(() => {
      button.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
    });
  button.focus();
  arrow("ArrowRight");
  expect(document.activeElement).toBe(button);
  expect(values()).toEqual(["Measured 25", "Measured 28", "Measured 20"]);
  expect(ranges()).toEqual([
    [0, 68],
    [0, 68],
    [0, 68],
  ]);
  expect(el.querySelectorAll('[data-axis-label="Z"]')).toHaveLength(1);
  arrow("ArrowLeft");
  expect(document.activeElement).toBe(button);
  expect(ranges()).toEqual([[0, 68]]);
  expect(p.onSeek).not.toHaveBeenCalled();
  expect(parentKey).not.toHaveBeenCalled();
});

it("searches a tensor by axis, restores choices and shares bounds with hidden commands", () => {
  const signals = [row, joint("J3", -24), joint("J4", 1)];
  render({ groups: branch, signals });
  expect($('input[aria-label="Search topics"]')).toBeTruthy();
  typeSearch("left position z");
  expect(values()).toEqual(["Measured 20"]);
  expect(ranges()).toEqual([[0, 68]]);
  typeSearch("J4");
  expect($('[data-waterfall-group="joints"] .wf-count').textContent).toBe(
    "1/2",
  );
  expect(ranges()).toEqual([[-48, 2]]);
  click("Joints");
  expect(tracks()).toHaveLength(0);
  typeSearch("J3");
  typeSearch("J4");
  expect(ranges()).toEqual([[-48, 2]]);
  click("Clear filter");
  expect(ranges()).toEqual([[0, 68]]);
  expect($('[aria-label="Joints"]').getAttribute("aria-expanded")).toBe(
    "false",
  );
});

it("keeps groups separate by units even for one reused range object", () => {
  const range = [0, 1] as const;
  const signals = [
    { ...joint("J1", 0), range },
    { ...joint("J2", 1), range, unit: "mm" },
  ];
  render({ groups: branch, signals });
  expect(el.querySelector(".wf-scale")).toBeNull();
  const scales = signalScales(
    [
      joint("A", 1),
      { ...joint("B", 200), unit: "mm" },
      { ...joint("C", 36), scaleGroup: false },
      { ...joint("D", -2), scaleGroup: "both" },
      { ...joint("E", 3), parentId: null, scaleGroup: "both" },
    ],
    branch,
  );
  expect([...scales.values()].map((x) => x.range)).toEqual([
    [0, 2],
    [0, 400],
    [0, 72],
    [-4, 6],
    [-4, 6],
  ]);
});

it("prunes empty branches before laying out guides and restores a search-only channel", () => {
  const groups = [
    { ...branch[0], defaultExpanded: true },
    { id: "loads", label: "Loads" },
  ];
  const signals = [
    joint("J1", 1),
    { ...joint("J2", 20), collapsed: true },
    { ...joint("J3", 4), parentId: "loads", collapsed: true },
  ];
  render({ groups, signals });
  expect(el.querySelectorAll("[data-waterfall-group]")).toHaveLength(1);
  expect(el.querySelector("[data-tree-trunk]")).toBeNull();
  expect(ranges()).toEqual([[0, 40]]);
  expect($('input[aria-label="Search topics"]')).toBeTruthy();
  typeSearch("J3");
  expect(ranges()).toEqual([[0, 8]]);
  render({ groups, signals, searchable: false });
  expect(ranges()).toEqual([[0, 40]]);
  expect(el.querySelector('[aria-label="Search topics"]')).toBeNull();
});

it("handles late signals, nested branches, invalid regex and repeated typed buffer updates", () => {
  const groups = [
    { id: "arm", label: "Arm" },
    { ...branch[0], parentId: "arm" },
  ];
  const measured = new Float32Array([1, 2]);
  const signal = {
    ...joint("J1", 1),
    range: [0, 100] as const,
    axes: [{ label: "J1", measured }],
  };
  render({ signals: [], groups, phases: [] });
  render({ signals: [signal], groups });
  expect(tracks()).toHaveLength(0);
  click("Joints");
  const path = () => $('[data-axis="J1"] path').getAttribute("d");
  const before = path();
  measured[1] = 68;
  render({ signals: [{ ...signal }], groups });
  expect(path()).not.toBe(before);
  expect(values()[0]).toContain("68");
  expect($('input[aria-label="Search topics"]')).toBeTruthy();
  click("Use regular expression");
  typeSearch("[");
  expect($("input").getAttribute("aria-invalid")).toBe("true");
  typeSearch("^j(1)$");
  expect(tracks()).toHaveLength(1);
  click("Case sensitive");
  expect(tracks()).toHaveLength(0);
  click("Clear filter");
  expect(tracks()).toHaveLength(1);
});

it("maintains one transport through folding and opening, including search and selected axis", () => {
  const change = vi.fn();
  const settings = (expanded: boolean) => ({
    disclosure: { expanded, onExpandedChange: change },
    leading: <span>Speed</span>,
  });
  const playback = render(settings(true));
  expect($('input[aria-label="Search topics"]')).toBeTruthy();
  typeSearch("left position");
  click("Collapse waterfall");
  expect(change).toHaveBeenCalledWith(false);
  render({ ...settings(false), playback });
  expect(el.querySelectorAll("[data-media-transport]")).toHaveLength(1);
  expect($(".wf-visualization").hidden).toBe(true);
  expect(el.querySelector("[data-waterfall-panel]")).toBeNull();
  render({ ...settings(true), playback });
  expect(($("input") as HTMLInputElement).value).toBe("left position");
  expect(values()[0]).toContain("25");
  expect(playback.onTogglePlay).not.toHaveBeenCalled();
  expect(playback.onSeek).not.toHaveBeenCalled();
});

it("supports a timeline of lanes without an empty top action", () => {
  render({
    signals: [],
    phases: [],
    lanes: [{ id: "robot", label: "Robot", intervals: phases }],
  });
  expect(el.querySelectorAll(".wf-lane")).toHaveLength(1);
  expect($("[data-waterfall-player]").dataset.view).toBe("timeline");
  expect($(".wf-lane-title").textContent).toBe("Robot");
});

it("leaves modified navigation keys alone on a vector disclosure", () => {
  const p = render({ signals: [row] });
  const button = $('button[aria-label="Left · Position"]');
  for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
    const event = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
      [modifier]: true,
    });
    act(() => {
      button.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(false);
  }
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(p.onSeek).not.toHaveBeenCalled();
});

it("renders a curve or timeline as a controlled panel under an external transport", () => {
  const clock = {
    currentTime: 0.08,
    duration: 1,
    onSeek: vi.fn(),
    step: 0.1,
    onStep: vi.fn(),
  };
  act(() => root.render(<WaterfallCurves {...clock} signals={[row]} />));
  expect($("[data-slot=waterfall-readout]").textContent).toBe("0.080s");
  expect($(".wf-point").style.left).toBe("0%");
  expect($(".wf-surface").style.getPropertyValue("--wf-position")).toBe("8%");
  expect($('[aria-label="Search topics"]')).not.toBeNull();
  expect($("[data-media-transport], [data-transport-segment]")).toBeNull();
  key("ArrowRight");
  expect(clock.onStep).toHaveBeenCalledExactlyOnceWith(1);
  const move = { id: "move", label: "Move", start: 0.085 };
  act(() => root.render(<WaterfallTimeline {...clock} phases={[move]} />));
  expect($("[data-media-transport], [data-waterfall-track], input")).toBeNull();
  expect($("[data-transport-time=current]").textContent).toBe("0.080s");
  click("Move");
  expect(clock.onSeek).toHaveBeenCalledExactlyOnceWith(0.085);
});

it.each([true, false])(
  "scrubs between frames when seekWhileDragging=%s",
  (live) => {
    const clock = {
      currentTime: 0,
      duration: 1,
      onSeek: vi.fn(),
      step: 0.1,
      seekWhileDragging: live,
    };
    act(() => root.render(<WaterfallCurves {...clock} signals={[row]} />));
    const axis = $("[data-time-ruler]");
    $(".wf-surface").setPointerCapture = vi.fn();
    vi.spyOn(axis, "getBoundingClientRect").mockReturnValue({
      left: 10,
      width: 1000,
    } as DOMRect);
    const point = (type: string, x: number) =>
      act(() => {
        const e = new MouseEvent(type, { bubbles: true, clientX: x + 10 });
        Object.assign(e, { pointerId: 1, pointerType: "mouse" });
        axis.dispatchEvent(e);
      });
    point("pointerdown", 40);
    point("pointermove", 85);
    expect($("[data-slot=waterfall-readout]").textContent).toBe("0.085s");
    expect(clock.onSeek.mock.calls).toEqual(live ? [[0.04], [0.085]] : []);
    point("pointerup", 85);
    expect(clock.onSeek.mock.calls).toEqual(
      live ? [[0.04], [0.085]] : [[0.085]],
    );
    act(() =>
      root.render(
        <WaterfallCurves {...clock} signals={[row]} continuous={false} />,
      ),
    );
    point("pointerdown", 85);
    point("pointerup", 85);
    expect(clock.onSeek).toHaveBeenLastCalledWith(0.1);
  },
);

it("finds an interpolation fraction on uneven clocks without changing measured readings", () => {
  const time = new Float64Array([0, 0.04, 0.12, 0.5]);
  const middle = sampleSpan(time, 0.08)!;
  expect(middle).toMatchObject({ from: 1, to: 2 });
  expect(middle.alpha).toBeCloseTo(0.5, 14);
  expect(nearestSample(time, 0.08)).toBe(1);
  expect(nearestSample(time, 0.08001)).toBe(2);
  expect(sampleSpan(time, 0.04)).toEqual({ from: 1, to: 1, alpha: 0 });
  expect(sampleSpan(time, 0.5)).toEqual({ from: 3, to: 3, alpha: 0 });
  expect(sampleSpan(Float32Array.of(0, 0.04, 0.12), 0.12)).toEqual({
    from: 2,
    to: 2,
    alpha: 0,
  });
  expect(nearestSample(Float32Array.of(0, 0.04, 0.12), 0.08)).toBe(1);
  expect(nearestSample([10.04, 10.12], 10.08)).toBe(0);
  expect(sampleSpan([], 0)).toBeNull();
  expect(sampleSpan([0, 0.5, 0.5, 1], 0.5)).toEqual({
    from: 1,
    to: 1,
    alpha: 0,
  });
  expect(sampleSpan([0, 0.5, 0.5, 1], 0.75)).toEqual({
    from: 2,
    to: 3,
    alpha: 0.5,
  });
  for (const value of [-0.001, 0.50001, Infinity, NaN])
    expect(sampleSpan(time, value)).toBeNull();
  expect(sampleSpan([0, NaN, 1], 0.2)).toBeNull();
});
it("reserves space for the playhead badge while keeping grid marks at their actual times", () => {
  const marks = [0, 1, 2, 3].map((time) => ({ time, label: time + "s" }));
  const names = (time: number) =>
    layoutRuler(marks, 300, (t) => (100 * t) / 3, {
      time,
      label: "0.000s",
    }).ticks.map((m) => m.label);
  expect(names(0)).toEqual(["", "1s", "2s", "3s"]);
  expect(names(1)).toEqual(["0s", "", "2s", "3s"]);
  expect(names(3)).toEqual(["0s", "1s", "2s", ""]);
  const long = layoutRuler(marks, 300, (t) => (100 * t) / 3, {
    time: 0,
    label: "01:23:45.678",
    inset: 6,
  });
  expect(long.badgeWidth).toBeGreaterThan(100);
  expect(long.ticks.map((m) => m.label)).toEqual(["", "", "2s", "3s"]);
  expect(minorTicks([0, 1, 1.6], 160, 1.6, 0.2)).toEqual([
    0.2, 0.4, 0.6, 0.8, 1.2, 1.4,
  ]);
  expect(minorTicks([0, 1], 160, 1, 1)).toEqual([]);
  expect(minorTicks([0, 1], 160, Infinity, 0.1)).toEqual([]);
});

it.each([
  [0.085, "ArrowRight", 0.1],
  [0.145, "ArrowLeft", 0.1],
  [0.3, "ArrowRight", 0.4],
  [0.1 + 0.2, "ArrowLeft", 0.2],
  [0.47, "ArrowLeft", 0.4],
  [0.4, "ArrowRight", 0.47],
] as const)(
  "steps from %s with %s to the adjacent time %s",
  (currentTime, arrow, expected) => {
    const clock = { currentTime, duration: 0.47, onSeek: vi.fn(), step: 0.1 };
    act(() => root.render(<WaterfallCurves {...clock} signals={[row]} />));
    key(arrow);
    expect(clock.onSeek).toHaveBeenCalledExactlyOnceWith(expected);
  },
);

function wheel(target: HTMLElement, init: WheelEventInit = {}) {
  const event = new WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    deltaY: -40,
    ...init,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event.defaultPrevented;
}

const prefix = () => $("[data-waterfall-prefix]");

it("shows a static shared prefix without intercepting scroll", () => {
  render();
  expect(prefix().textContent).toBe("/observations/");
  expect(wheel($(".wf-rowhead"))).toBe(false);
  expect($(".wf-heading").nextElementSibling).toBe(prefix());
});

it("does not consume a scroll when paths lack a common folder", () => {
  render({ signals: [{ ...row, targetTopic: "/commands/left" }] });
  expect(wheel($(".wf-rowhead"))).toBe(false);
  expect(prefix()).toBeNull();
  render({ signals: [{ ...row, targetTopic: undefined, topic: undefined }] });
  expect(wheel($(".wf-rowhead"))).toBe(false);
  expect(prefix()).toBeNull();
});

it("keeps one host-controlled rate and time as the player switches views and folds", () => {
  const base = render();
  expect($('[aria-label="Playback speed"]')).toBeNull();
  const onPlaybackRateChange = vi.fn();
  const playback = {
    ...base,
    currentTime: 0.375,
    playbackRate: 0.75,
    playbackRates: [2, 0, -1, NaN, 1, 1, Infinity],
    onPlaybackRateChange,
  };
  const show = (expanded: boolean) =>
    render({
      playback,
      disclosure: { expanded, onExpandedChange: vi.fn(), scrubber: true },
    });
  show(true);
  const rate = $('[aria-label="Playback speed"]') as HTMLSelectElement;
  expect([...rate.options].map((o) => o.text)).toEqual(["0.75×", "1×", "2×"]);
  expect(rate.value).toBe("0.75");
  expect($(".wf-toolbar [data-waterfall-current]").textContent).toBe("0.375s");
  expect($("[data-slot=waterfall-readout]").textContent).toBe("0.375s");
  act(() => {
    rate.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true }),
    );
    rate.value = "2";
    rate.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(onPlaybackRateChange).toHaveBeenCalledExactlyOnceWith(2);
  expect(base.onTogglePlay).not.toHaveBeenCalled();
  expect(base.onSeek).not.toHaveBeenCalled();
  playback.playbackRate = 2;
  show(true);
  click("Timeline");
  expect($(".wf-toolbar [data-waterfall-current]").textContent).toBe("0.375s");
  show(false);
  expect($('[aria-label="Playback speed"]')).toBe(rate);
  expect(rate.value).toBe("2");
  expect($(".wf-toolbar [data-waterfall-current]").textContent).toBe("0.375s");
  expect($("[data-transport-time=duration]").textContent).toBe("2.000s");
  render({ playback: { ...playback, disabled: true } });
  expect(rate.disabled).toBe(true);
});

it("folds an attached player down to the bar and keeps its prefix on reopening", () => {
  const show = (expanded: boolean) =>
    render({
      transport: "attached",
      height: 286,
      disclosure: { expanded, onExpandedChange: vi.fn() },
    });
  show(true);
  const player = () => $("[data-waterfall-player]");
  expect(player().dataset.transportPlacement).toBe("attached");
  expect(player().style.height).toBe("286px");
  wheel($(".wf-rowhead"));
  show(false);
  expect(player().style.height).toBe("");
  show(true);
  expect(prefix().textContent).toBe("/observations/");
});

it("isolates a signal and restores its siblings without seeking", () => {
  const playback = render({
    signals: [row, { ...row, id: "other", part: "Other" }],
  });
  const count = () => document.querySelectorAll(".wf-strip").length;
  expect(count()).toBe(2);
  act(() => $(".wf-strip .wf-solo").click());
  expect(count()).toBe(1);
  expect($(".wf-head .wf-query")).toBeTruthy();
  expect(prefix().querySelector("button")?.getAttribute("aria-label")).toBe("Back to /observations/");
  act(() => $(".wf-back").click());
  expect(count()).toBe(2);
  expect(playback.onSeek).not.toHaveBeenCalled();
});

it("returns to an expanded vector, then collapses only that vector", () => {
  const playback = render();
  act(() => $('.wf-disclosure').click());
  const axis = $('[data-axis-label] .wf-solo');
  act(() => axis.click());
  expect($('.wf-back').getAttribute('aria-label')).toBe('Back to Left Position');
  act(() => $('.wf-back').click());
  expect(document.activeElement).toBe(axis);
  expect($('.wf-disclosure').getAttribute('aria-expanded')).toBe('true');
  act(() => $('.wf-back').click());
  expect($('.wf-disclosure').getAttribute('aria-expanded')).toBe('false');
  expect($('.wf-back')).toBeNull();
  expect(playback.onSeek).not.toHaveBeenCalled();
});

it("records explicit inputs once, even with a stationary or reversing clock", () => {
  render();
  expect(el.querySelector("[data-user-actions]")).toBeNull();
  const userActions = createUserActions();
  const playback = render({ userActions });
  expect(userActions.getSnapshot()).toEqual([]);
  act(() => $('[data-transport-action="play"]').click());
  key("End");
  render({ userActions, playback: { ...playback, currentTime: 0.5 } });
  act(() => {
    userActions.record(0.5, "Grab");
    userActions.record(0.5, "Release");
    userActions.reset();
  });
  expect(userActions.getSnapshot().map(e => [e.run, e.time, e.label])).toEqual([
    [1, 1, "Play"], [1, 2, "Seek"], [1, 0.5, "Grab"], [1, 0.5, "Release"], [2, 0, "Reset"]
  ]);
  expect(playback.onSeek).toHaveBeenCalledTimes(1);
  expect(playback.onTogglePlay).toHaveBeenCalledOnce();
});

it("bounds each player’s history independently", () => {
  const a = createUserActions();
  const b = createUserActions();
  for (let i = 0; i < 300; i++) a.record(i, "Step");
  a.record(NaN, "Bad time");
  a.record(-1, "Negative time");
  expect(a.getSnapshot()).toHaveLength(256);
  expect(a.getSnapshot()[0].time).toBe(44);
  expect(b.getSnapshot()).toHaveLength(0);
});

it("zooms the timeline at the cursor and pans without seeking", () => {
  const clock = render({ defaultView: "timeline" });
  const surface = $(".wf-surface"), viewport = $(".wf-window");
  Object.defineProperty(surface, "clientWidth", { get: () => parseFloat(surface.style.width) || 800 });
  expect(wheel(surface, { ctrlKey: true, clientX: 400 })).toBe(true);
  const width = surface.clientWidth;
  expect(width).toBeGreaterThan(800);
  expect(viewport.scrollLeft).toBeCloseTo((width - 800) / 2);
  expect(wheel(surface, { altKey: true, clientX: 400 })).toBe(true);
  expect(surface.clientWidth).toBeGreaterThan(width);
  const left = viewport.scrollLeft;
  expect(wheel(surface, { shiftKey: true, deltaY: 25 })).toBe(true);
  expect(viewport.scrollLeft).toBeCloseTo(left + 25);
  expect(wheel(surface, { deltaX: -10, deltaY: 0 })).toBe(true);
  expect(viewport.scrollLeft).toBeCloseTo(left + 15);
  expect(wheel(surface)).toBe(false);
  expect(clock.onSeek).not.toHaveBeenCalled();
});

it("windows long runs, follows the live edge and preserves a manual scale without seeking", () => {
  const phases = Array.from({ length: 6000 }, (_, i) => ({
    id: String(i), label: "Step " + i, start: i / 10,
  }));
  const playback = render({ defaultView: "timeline" });
  const surface = $(".wf-surface");
  Object.defineProperty(surface, "clientWidth", { get: () => parseFloat(surface.style.width) || 800 });
  const slider = () => $(".wf-zoom [role=slider]");
  const update = (duration: number) => render({
    defaultView: "timeline", phases,
    playback: { ...playback, duration, currentTime: duration },
  });
  expect(slider().getAttribute("aria-valuenow")).toBe("1");
  update(300);
  expect(slider().getAttribute("aria-valuenow")).toBe("10");
  expect($('[data-transport-segment="2999"]')).toBeTruthy();
  expect($('[data-transport-segment="0"]')).toBeNull();
  expect(el.querySelectorAll("[data-transport-segment]").length).toBeLessThan(340);
  update(600);
  expect($('[data-transport-segment="5999"]')).toBeTruthy();
  expect($('[data-transport-segment="2999"]')).toBeNull();
  click("Zoom out");
  const manual = slider().getAttribute("aria-valuenow");
  expect(Number(manual)).toBeLessThan(20);
  update(610);
  expect(slider().getAttribute("aria-valuenow")).toBe(manual);
  act(() => slider().dispatchEvent(new MouseEvent("dblclick", { bubbles: true })));
  expect(slider().getAttribute("aria-valuenow")).toBe("1");
  expect(playback.onSeek).not.toHaveBeenCalled();
});

it("pads timeline phases and lanes together and keeps curves full width", () => {
  render({
    view: "timeline",
    timelinePadding: 120,
    phases: [phases[0]],
    lanes: [{ id: "motion", label: "Motion", intervals: [phases[0]] }],
  });
  const rail = $('.wf-panel[data-view="timeline"] .wf-window');
  expect(rail.style.paddingInlineEnd).toBe("120px");
  expect(rail.querySelectorAll("[data-transport-segment]")).toHaveLength(2);
  render({ view: "curves", timelinePadding: 120 });
  expect($('.wf-panel[data-view="curves"] .wf-window').style.paddingInlineEnd).toBe("");
});
