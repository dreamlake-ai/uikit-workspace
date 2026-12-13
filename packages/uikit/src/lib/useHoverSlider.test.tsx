// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Menu } from "../components/Menu/Menu";
import { MenuItem } from "../components/Menu/MenuItem";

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
  vi.unstubAllGlobals();
  container.remove();
  document.body.innerHTML = "";
});

const slider = () =>
  document.querySelector<HTMLElement>("[data-uikit-hover-slider]")!;
const move = (el: Element) =>
  act(() => {
    el.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }),
    );
  });

function render() {
  act(() =>
    root.render(
      <Menu open onOpenChange={() => {}} trigger={() => <button>open</button>}>
        <MenuItem label="One" />
        <button role="menuitemradio" aria-checked="true">
          Current
        </button>
        <MenuItem label="Off" disabled />
        <MenuItem label="Delete" danger />
      </Menu>,
    ),
  );
}

it("is one fill per panel, shown while a row is under the pointer", () => {
  render();
  expect(document.querySelectorAll("[data-uikit-hover-slider]")).toHaveLength(
    1,
  );
  expect(slider().hasAttribute("data-ready")).toBe(false);
  move(document.querySelector('[role="menuitem"]')!);
  expect(slider().hasAttribute("data-ready")).toBe(true);
});

it("steps aside on the selected row, so grey never mixes into the accent fill", () => {
  render();
  move(document.querySelector('[role="menuitem"]')!);
  move(document.querySelector('[aria-checked="true"]')!);
  expect(slider().hasAttribute("data-ready")).toBe(false);
});

it("gives a disabled row no hover", () => {
  render();
  move(document.querySelector("[data-disabled]")!);
  expect(slider().hasAttribute("data-ready")).toBe(false);
});

it("steps aside on a danger row, which paints its own red hover", () => {
  render();
  move(document.querySelector('[role="menuitem"]')!);
  move(document.querySelector("[data-danger]")!);
  expect(slider().hasAttribute("data-ready")).toBe(false);
});

it("steps aside when the hovered row leaves without the pointer moving", async () => {
  // A row that turns into something else under a resting pointer — the note
  // version menu's "Name and save" becoming its name field.
  function Swap() {
    const [editing, setEditing] = useState(false);
    return (
      <Menu open onOpenChange={() => {}} trigger={() => <button>open</button>}>
        {editing ? (
          <input aria-label="Name" />
        ) : (
          <button role="menuitem" onClick={() => setEditing(true)}>
            Name and save
          </button>
        )}
      </Menu>
    );
  }
  act(() => root.render(<Swap />));
  const row = document.querySelector<HTMLElement>('[role="menuitem"]')!;
  move(row);
  expect(slider().hasAttribute("data-ready")).toBe(true);
  await act(async () => {
    row.click();
    // MutationObserver callbacks are microtasks.
    await Promise.resolve();
  });
  expect(document.querySelector('[aria-label="Name"]')).not.toBeNull();
  expect(slider().hasAttribute("data-ready")).toBe(false);
});

it("follows expansion and collapse of the same hovered row without a pointer event", () => {
  type Listener = { elements: Set<Element>; notify: () => void };
  const listeners: Listener[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      elements = new Set<Element>();
      constructor(notify: () => void) {
        listeners.push({ elements: this.elements, notify });
      }
      observe(element: Element) {
        this.elements.add(element);
      }
      unobserve(element: Element) {
        this.elements.delete(element);
      }
      disconnect() {
        this.elements.clear();
      }
    },
  );
  render();
  const row = document.querySelector<HTMLElement>('[role="menuitem"]')!;
  let height = 40;
  vi.spyOn(row, "getBoundingClientRect").mockImplementation(() => ({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 80,
    bottom: height,
    width: 80,
    height,
    toJSON: () => ({}),
  }));
  move(row);
  expect(slider().style.height).toBe("40px");
  const tracked = listeners.find((entry) => entry.elements.has(row))!;
  for (height of [96, 40]) {
    act(() => tracked.notify());
    expect(slider().style.height).toBe(height + "px");
  }
  move(document.querySelector('[aria-checked="true"]')!);
  expect(tracked.elements.size).toBe(0);
});
