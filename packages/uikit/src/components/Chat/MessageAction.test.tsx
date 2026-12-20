// @vitest-environment jsdom
import { act, createRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MessageAction } from "./ChatMessage";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.useFakeTimers();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});
it("keeps the same focusable button and accessible label after its one-second hint disappears", async () => {
  const ref = createRef<HTMLButtonElement>();
  await act(async () =>
    root.render(
      <MessageAction ref={ref} label="Fork from here">
        <svg />
      </MessageAction>,
    ),
  );
  const button = host.querySelector("button")!;
  expect(ref.current).toBe(button);
  expect(button.title).toBe("");
  expect(button.textContent).toBe("");
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
  await act(async () => button.focus());
  const tooltip = document.querySelector('[role="tooltip"]')!;
  expect(tooltip.textContent).toBe("Fork from here");
  expect(button.getAttribute("aria-describedby")).toBe(tooltip.id);
  await act(async () => vi.advanceTimersByTime(999));
  expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  await act(async () => vi.advanceTimersByTime(1));
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
  expect(host.querySelector("button")).toBe(button);
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-label")).toBe("Fork from here");
  expect(button.hasAttribute("aria-describedby")).toBe(false);
});
it("dismisses on Escape, click and blur while forwarding host handlers", async () => {
  const click = vi.fn(),
    key = vi.fn(),
    focus = vi.fn(),
    blur = vi.fn();
  await act(async () =>
    root.render(
      <MessageAction
        label="Reply"
        onClick={click}
        onKeyDown={key}
        onFocus={focus}
        onBlur={blur}
      >
        <svg />
      </MessageAction>,
    ),
  );
  const button = host.querySelector("button")!;
  await act(async () => button.focus());
  expect(focus).toHaveBeenCalledOnce();
  await act(async () =>
    button.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
  expect(key).toHaveBeenCalledOnce();
  await act(async () => {
    button.blur();
    button.focus();
  });
  expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  await act(async () => button.click());
  expect(click).toHaveBeenCalledOnce();
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
  await act(async () => {
    button.blur();
    button.focus();
  });
  await act(async () => button.blur());
  expect(blur).toHaveBeenCalledTimes(3);
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
});
it("reopens on a later hover and cancels an active hint when the action becomes disabled", async () => {
  await act(async () =>
    root.render(
      <MessageAction label="Edit">
        <svg />
      </MessageAction>,
    ),
  );
  const button = host.querySelector("button")!;
  await act(async () =>
    button.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })),
  );
  expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  await act(async () =>
    button.dispatchEvent(new MouseEvent("mouseout", { bubbles: true })),
  );
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
  await act(async () =>
    button.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })),
  );
  expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  await act(async () =>
    root.render(
      <MessageAction label="Edit" disabled>
        <svg />
      </MessageAction>,
    ),
  );
  expect(button.disabled).toBe(true);
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
  await act(async () => vi.advanceTimersByTime(1000));
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
});
