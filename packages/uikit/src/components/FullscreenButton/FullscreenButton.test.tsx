// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FullscreenButton } from "./FullscreenButton";
import { TooltipProvider } from "../Tooltip";

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const button = () => container.querySelector("button")!;

it("offers to enter fullscreen, and reports a click", () => {
  const onClick = vi.fn();
  act(() =>
    root.render(
      <TooltipProvider>
        <FullscreenButton onClick={onClick} />
      </TooltipProvider>,
    ),
  );
  expect(button().getAttribute("aria-label")).toBe("Enter fullscreen");
  expect(button().getAttribute("aria-pressed")).toBe("false");
  act(() => button().click());
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("offers to exit once fullscreen, and says it is pressed", () => {
  act(() =>
    root.render(
      <TooltipProvider>
        <FullscreenButton isFullscreen />
      </TooltipProvider>,
    ),
  );
  expect(button().getAttribute("aria-label")).toBe("Exit fullscreen");
  expect(button().getAttribute("aria-pressed")).toBe("true");
});

it("keeps the glyph out of the accessibility tree", () => {
  act(() =>
    root.render(
      <TooltipProvider>
        <FullscreenButton />
      </TooltipProvider>,
    ),
  );
  expect(button().querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
});
