// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { CanvasDock } from "./CanvasDock";

it("keeps the next grip engaged when the previous grip loses focus", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    act(() => root.render(<CanvasDock items={[
      { id: "a", label: "Camera", corner: "top-left", content: "3D" },
      { id: "b", label: "View", corner: "top-right", content: "Zoom" },
    ]} />));
    const [a, b] = host.querySelectorAll<HTMLButtonElement>("[data-canvas-grip]");
    b.setPointerCapture = vi.fn();
    act(() => a.focus());
    act(() => {
      b.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true, isPrimary: true, pointerId: 1, button: 0,
      }));
      b.focus();
    });
    expect(b.getAttribute("aria-pressed")).toBe("true");
    act(() => b.blur());
    expect(b.getAttribute("aria-pressed")).toBe("false");
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
