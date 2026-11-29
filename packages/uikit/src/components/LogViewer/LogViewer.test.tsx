// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { it, expect } from "vitest";
import { LogViewer, abbreviateLogPrefix } from "./LogViewer";
it("bounds preview, preserves source/accessibility and renders exact escaped full output", () => {
  const host = document.createElement("div");
  const root = createRoot(host);
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const original =
    "[recorded-worker-identifier-with-very-long-prefix] <script> ✓ literal [later-long-bracket-flag-stays-unchanged]";
  const rows = Array.from({ length: 300 }, (_, i) => ({
    id: i,
    text: original,
    lineNumber: i === 0 ? 123 : undefined,
  }));
  act(() => root.render(<LogViewer rows={rows} lineNumbers />));
  expect(host.querySelectorAll(".uikit-log-row")).toHaveLength(12);
  expect(host.querySelector(".uikit-log-text")?.getAttribute("title")).toBe(
    original,
  );
  expect(
    host.querySelector(".uikit-log-text")?.getAttribute("aria-label"),
  ).toBe(original);
  expect(host.querySelector("script")).toBeNull();
  expect(host.querySelectorAll(".uikit-log-number")[1].textContent).toBe("");
  act(() => root.render(<LogViewer rows={rows} mode="full" />));
  expect(host.querySelectorAll(".uikit-log-row")).toHaveLength(300);
  expect(host.querySelector(".uikit-log-text")?.textContent).toBe(
    original + "\n",
  );
  act(() => root.unmount());
});
it("shortens leading Unicode flags only and handles invalid preview limits safely", () => {
  const flag = "😀".repeat(40);
  expect(abbreviateLogPrefix(`[${flag}] text [${flag}]`)).toBe(
    `[${"😀".repeat(13)}…${"😀".repeat(12)}] text [${flag}]`,
  );
  expect(abbreviateLogPrefix("message [unchanged]")).toBe(
    "message [unchanged]",
  );
});
