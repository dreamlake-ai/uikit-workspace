// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, it, expect } from "vitest";
import { StatusStackIcon, type StatusStackIconProps } from "./StatusStackIcon";
let host: HTMLDivElement, root: Root;
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});
const render = (props: StatusStackIconProps) =>
  act(() => root.render(<StatusStackIcon {...props} />));
it("requires explicit completeness and nonempty all-passed counts for the completion check", () => {
  render({ counts: { passed: 3, failed: 0, other: 0 }, complete: false });
  expect(host.querySelector("[data-status-check]")).toBeNull();
  expect(host.querySelector("svg")!.getAttribute("aria-label")).toBe(
    "3 passed, 0 failed, 0 running, 0 other; incomplete",
  );
  render({ counts: { passed: 3, failed: 0, other: 0 }, complete: true });
  expect(host.querySelector("[data-status-check]")).not.toBeNull();
  expect(
    host
      .querySelector("[data-status-check] path:last-child")!
      .getAttribute("stroke"),
  ).toBe("#23aaff");
  expect(
    [...host.querySelectorAll("[data-status-layer]")].every(
      (el) => el.getAttribute("data-status-layer") === "passed",
    ),
  ).toBe(true);
  render({ counts: { passed: 0, failed: 0, other: 0 }, complete: true });
  expect(host.querySelector("[data-status-check]")).toBeNull();
  expect(
    host
      .querySelector("[data-status-layer]")!
      .getAttribute("data-status-layer"),
  ).toBe("other");
});
it("retains exact accessible counts and category presence without pretending to show percentages", () => {
  render({
    counts: { passed: 97, failed: 2, other: 1 },
    complete: true,
    label: "Validation",
  });
  expect(host.querySelector("svg")!.getAttribute("role")).toBe("img");
  expect(host.querySelector("svg")!.getAttribute("aria-label")).toBe(
    "Validation: 97 passed, 2 failed, 0 running, 1 other; complete",
  );
  expect(
    [...host.querySelectorAll("[data-status-layer]")].map((el) =>
      el.getAttribute("data-status-layer"),
    ),
  ).toEqual(["other", "failed", "passed"]);
  expect(host.querySelector("[data-status-check]")).toBeNull();
  expect(
    host.querySelector('button,a,[tabindex],[role="progressbar"]'),
  ).toBeNull();
});
it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  "invalid count %s cannot produce a completion check",
  (passed) => {
    render({ counts: { passed, failed: 0, other: 0 }, complete: true });
    expect(host.querySelector("svg")!.getAttribute("aria-label")).toBe(
      "Status unavailable",
    );
    expect(host.querySelector("[data-status-check]")).toBeNull();
  },
);
it("allows decorative use without duplicating the containing control accessible label", () => {
  render({
    counts: { passed: 1, failed: 0, other: 0 },
    complete: true,
    decorative: true,
  });
  expect(host.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  expect(host.querySelector("svg")!.hasAttribute("aria-label")).toBe(false);
  expect(host.querySelector("svg")!.getAttribute("width")).toBe("18");
});

it("keeps explicit running entries separate from other outcomes and suppresses all-passed completion", () => {
  render({
    counts: { passed: 4, failed: 1, running: 2, other: 1 },
    complete: false,
  });
  expect(host.querySelector("svg")!.getAttribute("aria-label")).toBe(
    "4 passed, 1 failed, 2 running, 1 other; incomplete",
  );
  expect(
    [...host.querySelectorAll("[data-status-layer]")].map((layer) =>
      layer.getAttribute("data-status-layer"),
    ),
  ).toEqual(["other", "failed", "running", "passed"]);
  render({
    counts: { passed: 4, failed: 0, running: 1, other: 0 },
    complete: true,
  });
  expect(host.querySelector("[data-status-check]")).toBeNull();
  render({
    counts: { passed: 4, failed: 0, running: -1, other: 0 },
    complete: true,
  });
  expect(host.querySelector("svg")!.getAttribute("aria-label")).toBe(
    "Status unavailable",
  );
});

it("prioritizes a clear failure badge over running without inventing a success state", () => {
  render({
    counts: { passed: 1, failed: 1, running: 2, other: 0 },
    complete: false,
  });
  expect(host.querySelector('[data-status-badge="failed"]')).not.toBeNull();
  expect(host.querySelector('[data-status-badge="running"]')).toBeNull();
  render({
    counts: { passed: 1, failed: 0, running: 2, other: 0 },
    complete: false,
  });
  expect(host.querySelector('[data-status-badge="running"]')).not.toBeNull();
  expect(host.querySelector("[data-status-check]")).toBeNull();
  render({
    counts: { passed: 1, failed: 0, running: 0, other: 0 },
    complete: false,
  });
  expect(host.querySelector("[data-status-badge]")).toBeNull();
});

it("settles only a selected group with a decided outcome into the full-size mark", () => {
  render({
    counts: { passed: 8, failed: 2, other: 0 },
    complete: true,
    active: true,
  });
  let svg = host.querySelector("svg")!;
  expect(svg.getAttribute("data-open")).toBe("true");
  expect(svg.getAttribute("data-settled")).toBe("true");
  expect(host.querySelector('[data-status-badge="failed"]')).not.toBeNull();
  render({
    counts: { passed: 8, failed: 0, other: 0 },
    complete: true,
    active: true,
  });
  svg = host.querySelector("svg")!;
  expect(svg.getAttribute("data-settled")).toBe("true");
  expect(host.querySelector("[data-status-check]")).not.toBeNull();
  // Running, undecided and inactive groups keep their layers.
  render({
    counts: { passed: 4, failed: 0, running: 2, other: 1 },
    complete: false,
    active: true,
  });
  svg = host.querySelector("svg")!;
  expect(svg.getAttribute("data-open")).toBe("true");
  expect(svg.hasAttribute("data-settled")).toBe(false);
  expect(host.querySelector('[data-status-badge="running"]')).not.toBeNull();
  render({
    counts: { passed: 5, failed: 0, other: 0 },
    complete: false,
    active: true,
  });
  expect(host.querySelector("svg")!.hasAttribute("data-settled")).toBe(false);
  expect(host.querySelector("[data-status-badge]")).toBeNull();
  render({
    counts: { passed: 8, failed: 2, other: 0 },
    complete: true,
    active: false,
  });
  expect(host.querySelector("svg")!.hasAttribute("data-settled")).toBe(false);
});

it("drives every layer and the outcome mark from the shared fan variable", () => {
  render({ counts: { passed: 8, failed: 2, other: 0 }, complete: true });
  const layers = [
    ...host.querySelectorAll<SVGPathElement>("[data-stack-layer]"),
  ];
  expect(layers).toHaveLength(2);
  for (const layer of layers) {
    expect(layer.style.transform).toContain("var(--uikit-stack-fan, 0)");
    expect(layer.style.transform).toContain("var(--uikit-stack-settle, 0)");
    expect(layer.style.transform).not.toContain("scaleX");
  }
  const badge = host.querySelector<SVGGElement>("[data-status-badge]")!;
  expect(badge.style.transform).toContain("var(--uikit-stack-fan, 0)");
  expect(badge.style.transform).toContain("var(--uikit-stack-settle, 0)");
  // Resting geometry fills the 24-unit box more fully than the 18-unit
  // original (18 wide, 8 tall) while staying inside it, and the pair stays
  // centered on the vertical middle.
  const diamonds = layers.map((layer) => {
    const [left, centerY, , top, right, , , bottom] = layer
      .getAttribute("d")!
      .replace(/[MZ]/g, "")
      .trim()
      .split(/\s+/)
      .map(Number);
    return { left, right, top, bottom, centerY };
  });
  for (const { left, right, top, bottom } of diamonds) {
    expect(right - left).toBeGreaterThanOrEqual(19.5);
    expect(bottom - top).toBeGreaterThanOrEqual(8.6);
    expect(left).toBeGreaterThanOrEqual(1.5);
    expect(right).toBeLessThanOrEqual(22.5);
  }
  expect((diamonds[0].centerY + diamonds[1].centerY) / 2).toBeCloseTo(12, 5);
  expect(diamonds[0].centerY - diamonds[1].centerY).toBeCloseTo(5.5, 5);
});
