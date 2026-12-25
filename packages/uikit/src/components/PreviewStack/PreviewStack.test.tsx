// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PreviewStack } from "./PreviewStack";

let host: HTMLDivElement;
let root: Root;
let motion = true;
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  motion = true;
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return motion;
    },
  }));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
function render(count = 3) {
  act(() =>
    root.render(
      <button>
        <PreviewStack
          previews={Array.from({ length: count }, (_, i) => (
            <span key={i}>{i}</span>
          ))}
        />
      </button>,
    ),
  );
  const stack = host.querySelector<HTMLSpanElement>(".uikit-preview-stack")!;
  stack.getBoundingClientRect = () => ({ left: 100, width: 300 }) as DOMRect;
  return stack;
}
function move(clientX: number, pointerType = "mouse", buttons = 0) {
  const event = new Event("pointermove", { bubbles: true });
  Object.assign(event, { clientX, pointerType, buttons });
  host.querySelector("button")!.dispatchEvent(event);
}
it("turns opposite the pointer in both directions within the fixed cover bounds", () => {
  const stack = render(5);
  expect(stack.querySelectorAll(".uikit-preview-stack-layer")).toHaveLength(3);
  expect(stack.querySelectorAll(".uikit-preview-stack-frame")).toHaveLength(1);
  const click = vi.fn();
  host.querySelector("button")!.addEventListener("click", click);
  for (const [x, pose] of [
    [-10, "2"],
    [250, "1"],
    [310, "0"],
    [900, "0"],
    [250, "1"],
    [110, "2"],
  ]) {
    move(x as number);
    expect(stack.dataset.page).toBe(pose);
  }
  expect(click).not.toHaveBeenCalled();
  host.querySelector("button")!.dispatchEvent(new Event("pointerleave"));
  expect(stack.dataset.page).toBeUndefined();
});
it("does not turn during touch, a pressed drag, or reduced motion", () => {
  const stack = render();
  move(350, "touch");
  move(350, "mouse", 1);
  expect(stack.dataset.page).toBeUndefined();
  motion = false;
  move(350);
  expect(stack.dataset.page).toBeUndefined();
});
it("removes listeners and resets the pose when covers become a single card or unmount", () => {
  const stack = render();
  const action = host.querySelector("button")!;
  move(350);
  expect(stack.dataset.page).toBe("0");
  render(1);
  expect(stack.querySelector(".uikit-preview-stack-frame")).toBeNull();
  move(350);
  expect(stack.dataset.page).toBeUndefined();
  render(3);
  move(350);
  expect(stack.dataset.page).toBe("0");
  act(() => root.render(null));
  const event = new Event("pointermove");
  Object.assign(event, { clientX: 150, pointerType: "mouse", buttons: 0 });
  action.dispatchEvent(event);
  expect(stack.dataset.page).toBeUndefined();
});
