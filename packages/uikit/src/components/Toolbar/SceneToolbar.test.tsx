// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SceneToolbar, viewKeyDown } from "./SceneToolbar";
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
function setup(fixed = false) {
  const view = { pan: vi.fn(), reset: vi.fn(), zoom: vi.fn() };
  const media = vi.fn();
  const el = document.createElement("div");
  document.body.append(el);
  function Host() {
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState(false);
    return (
      <div onKeyDown={media}>
        <div
          tabIndex={0}
          data-view=""
          onKeyDownCapture={(e) => viewKeyDown(e, view)}
        >
          <input />
        </div>
        <SceneToolbar
          pan={pan}
          onPanChange={setPan}
          onResetView={view.reset}
          end={<button aria-label="Full screen" />}
          zoom={
            fixed
              ? undefined
              : { zoom, minZoom: 0.5, maxZoom: 2, onZoom: setZoom }
          }
        >
          <button aria-label="Grid" />
        </SceneToolbar>
      </div>
    );
  }
  root = createRoot(el);
  act(() => root.render(<Host />));
  const byLabel = (name: string) =>
    el.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
  const click = (name: string) => act(() => byLabel(name).click());
  const slider = byLabel("Zoom");
  const value = () => Number(slider.getAttribute("aria-valuenow"));
  const key = (item: Element, key: string, extras: KeyboardEventInit = {}) =>
    act(() => {
      item.dispatchEvent(
        new KeyboardEvent("keydown", {
          key,
          ...extras,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
  return { el, view, media, byLabel, click, slider, value, key };
}
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
});

describe("scene toolbar", () => {
  it("keeps user actions and hides camera controls on a fixed sensor", () => {
    const { byLabel } = setup(true);
    expect(byLabel("Zoom")).toBeNull();
    expect(byLabel("Pan")).toBeNull();
    expect(byLabel("Grid")).toBeTruthy();
    expect(byLabel("Full screen")).toBeTruthy();
  });

  it("reports absolute zoom for buttons, keyboard, limits and reset", () => {
    const { byLabel, click, slider, key, media, value, view } = setup();
    expect(slider.textContent).toBe("1.00×");
    click("Pan");
    expect(byLabel("Pan").getAttribute("aria-pressed")).toBe("true");
    click("Zoom in");
    expect(value()).toBeCloseTo(1.22);
    key(slider, "ArrowLeft");
    expect(value()).toBeCloseTo(1);
    key(slider, "ArrowUp", { shiftKey: true });
    expect(value()).toBeCloseTo(1.01);
    key(slider, "End");
    expect(byLabel("Zoom in").hasAttribute("disabled")).toBe(true);
    key(slider, "Home");
    expect(value()).toBe(0.5);
    key(slider, "0");
    expect(value()).toBe(1);
    expect(media).not.toHaveBeenCalled();
    click("Reset view");
    expect(view.reset).toHaveBeenCalledOnce();
  });

  it("tracks horizontal travel, reverses at the limit and cancels on blur", () => {
    const { slider, value } = setup();
    const pointer = (type: string, clientX: number, clientY = 0) =>
      act(() => {
        slider.dispatchEvent(
          Object.assign(
            new MouseEvent(type, {
              clientX,
              clientY,
              buttons: 1,
              bubbles: true,
              cancelable: true,
            }),
            { pointerId: 3 },
          ),
        );
      });
    pointer("pointerdown", 10);
    pointer("pointermove", 10, 85);
    expect(value()).toBe(1);
    pointer("pointermove", 600);
    expect(value()).toBe(2);
    pointer("pointermove", 590);
    expect(value()).toBeLessThan(2);
    const held = value();
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    pointer("pointermove", 10);
    expect(value()).toBe(held);
    act(() => {
      slider.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
    expect(value()).toBe(1);
  });

  it("reserves navigation keys only on the viewport", () => {
    const { el, key, view, media } = setup();
    const viewport = el.querySelector("[data-view]")!;
    key(viewport, "ArrowLeft");
    key(viewport, "ArrowDown", { shiftKey: true });
    expect(view.pan.mock.calls).toEqual([
      [24, 0],
      [0, -72],
    ]);
    key(viewport, "+");
    key(viewport, "-");
    expect(view.zoom.mock.calls).toEqual([[1.22], [1 / 1.22]]);
    key(viewport, "0");
    expect(view.reset).toHaveBeenCalledOnce();
    expect(media).not.toHaveBeenCalled();
    key(viewport, "=", { ctrlKey: true });
    key(viewport, " ");
    key(el.querySelector("input")!, "ArrowRight");
    expect(media).toHaveBeenCalledTimes(3);
    expect(view.pan).toHaveBeenCalledTimes(2);
  });
});
