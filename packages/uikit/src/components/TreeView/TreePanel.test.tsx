// @vitest-environment jsdom
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TreePanel } from "./TreePanel";
import { nearestTimelineSample } from "../Timeline/sample";

it("keeps the workflow header outside the scroll region", () => {
  const el = document.createElement("div");
  el.innerHTML = renderToStaticMarkup(<TreePanel label="Files" header="Workflow">Tools</TreePanel>);
  expect(el.querySelector("[data-tree-scroll]")?.textContent).toBe("Tools");
  expect(el.querySelector("section")?.textContent).toBe("WorkflowTools");
});
it("bounds replay of live tasks and resolves ties to the previous frame", () => {
  const samples = Float32Array.of(0, 1, 3);
  expect([-1, 0, 0.7, 2, 3, 9].map(t => nearestTimelineSample(samples, t))).toEqual([0,0,1,1,2,2]);
  expect(nearestTimelineSample([], 0)).toBeNull();
  expect(nearestTimelineSample(samples, NaN)).toBeNull();
});
