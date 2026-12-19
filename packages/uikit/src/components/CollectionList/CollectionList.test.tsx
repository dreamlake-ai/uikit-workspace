// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { PreviewSurface } from "../PreviewStack";
import {
  CollectionList,
  CollectionRow,
  PinnedCollectionDrawer,
} from "./CollectionList";

it("keeps menu actions independent of row navigation and exposes pin status", () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const select = vi.fn(),
    pin = vi.fn(),
    rowKey = vi.fn();
  try {
    act(() =>
      root.render(
        <CollectionRow
          role="button"
          tabIndex={0}
          onClick={select}
          onKeyDown={rowKey}
          icon={null}
          name="Evaluation"
          pinned
          actions={<button onClick={pin}>Pin to top</button>}
        />,
      ),
    );
    expect(
      host.querySelector('[aria-label="Pinned in this collection"]'),
    ).not.toBeNull();
    // The badge remains announced after moving into the otherwise decorative icon slot.
    expect(
      host
        .querySelector('[aria-label="Pinned in this collection"]')!
        .closest('[aria-hidden="true"]'),
    ).toBeNull();
    const button = host.querySelector("button")!;
    act(() => button.click());
    expect(pin).toHaveBeenCalledOnce();
    expect(select).not.toHaveBeenCalled();
    act(() =>
      button.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      ),
    );
    expect(rowKey).not.toHaveBeenCalled();
    act(() =>
      host.querySelector<HTMLElement>(".uikit-collection-row")!.click(),
    );
    expect(select).toHaveBeenCalledOnce();
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it("opens pins by default, links the disclosure, and makes collapsed children inert", () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    act(() =>
      root.render(
        <PinnedCollectionDrawer count={1}>
          <button>Research brief</button>
        </PinnedCollectionDrawer>,
      ),
    );
    const trigger = host.querySelector<HTMLButtonElement>(
      '[aria-label="Pinned"]',
    )!;
    const content = host.querySelector<HTMLElement>(
      '[aria-label="Pinned items"]',
    )!;
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(content.id);
    expect(content.hasAttribute("inert")).toBe(false);
    act(() => trigger.click());
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(content.hasAttribute("inert")).toBe(true);
    act(() => trigger.click());
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it("retains row DOM and follows grid geometry while ignoring hidden items", () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const render = (columns: number) => (
    <CollectionList columns={columns}>
      {[0, 1, 2, 3, 4, 5].map((id) => (
        <CollectionRow
          key={id}
          role="button"
          tabIndex={0}
          icon={null}
          name={`file-${id}`}
        />
      ))}
    </CollectionList>
  );
  try {
    act(() => root.render(render(1)));
    const rows = Array.from(
      host.querySelectorAll<HTMLElement>("[data-collection-item]"),
    );
    act(() => root.render(render(3)));
    expect(Array.from(host.querySelectorAll("[data-collection-item]"))).toEqual(
      rows,
    );
    rows.forEach((row, i) => {
      const rect = {
        x: (i % 3) * 90,
        y: Math.floor(i / 3) * 80,
        width: 80,
        height: 70,
      } as DOMRect;
      row.getBoundingClientRect = () => rect;
      row.getClientRects = () => [rect] as unknown as DOMRectList;
    });
    rows[0].focus();
    act(() =>
      rows[0].dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(document.activeElement).toBe(rows[1]);
    act(() =>
      rows[1].dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(document.activeElement).toBe(rows[4]);
    rows[5].setAttribute("inert", "");
    act(() =>
      rows[4].dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(document.activeElement).not.toBe(rows[5]);
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it("keeps a one-column grid in tile presentation without replacing rows", () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const render = (grid: boolean) =>
    root.render(
      <CollectionList columns={1} grid={grid}>
        <CollectionRow
          name="Scene.usdz"
          icon={<span>icon</span>}
          thumbnail={<img alt="Scene preview" />}
        />
      </CollectionList>,
    );
  try {
    act(() => render(true));
    const row = host.querySelector(".uikit-collection-row");
    expect(host.querySelector('[data-columns="1"]')).not.toBeNull();
    expect(host.querySelector('[data-presentation="tile"]')).not.toBeNull();
    expect(host.querySelector("img")).not.toBeNull();
    act(() => render(false));
    expect(host.querySelector(".uikit-collection-row")).toBe(row);
    expect(host.querySelector("[data-columns]")).toBeNull();
    expect(host.querySelector('[data-presentation="tile"]')).toBeNull();
    expect(host.querySelector("img")).toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it("keeps interactive icons announced and separate from row activation", () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const row = vi.fn(),
    filter = vi.fn();
  try {
    act(() =>
      root.render(
        <CollectionRow
          name="GPU tests"
          iconInteractive
          icon={
            <button aria-label="Filter by passed" onClick={filter}>
              ✓
            </button>
          }
          onClick={row}
          onKeyDown={row}
        />,
      ),
    );
    const button = host.querySelector("button")!;
    expect(button.closest('[aria-hidden="true"]')).toBeNull();
    act(() => button.click());
    act(() =>
      button.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      ),
    );
    expect(filter).toHaveBeenCalledOnce();
    expect(row).not.toHaveBeenCalled();
  } finally {
    act(() => root.unmount());
  }
});

it("keeps compact selection, disclosure and native source links independent", () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const select = vi.fn(),
    disclose = vi.fn(),
    outer = vi.fn();
  try {
    act(() =>
      root.render(
        <CollectionRow
          compact
          onClick={outer}
          iconInteractive
          icon={
            <button aria-label="Expand group" onClick={disclose}>
              +
            </button>
          }
          name={<button onClick={select}>Trial one</button>}
          actions={<a href="#recorded-source">Source</a>}
        />,
      ),
    );
    expect(host.querySelector("[data-compact]")).not.toBeNull();
    const link = host.querySelector("a")!;
    // Inspect cancellation directly because the action deliberately stops bubbling.
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    act(() => link.dispatchEvent(click));
    expect(click.defaultPrevented).toBe(false);
    expect(select).not.toHaveBeenCalled();
    expect(outer).not.toHaveBeenCalled();
    act(() =>
      host
        .querySelector<HTMLButtonElement>('[aria-label="Expand group"]')!
        .click(),
    );
    expect(disclose).toHaveBeenCalledOnce();
    expect(outer).not.toHaveBeenCalled();
    act(() => host.querySelectorAll<HTMLButtonElement>("button")[1]!.click());
    expect(select).toHaveBeenCalledOnce();
    expect(host.querySelector("button button, button a, a button")).toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it("keeps preview navigation keys while isolating sibling menu actions", () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const rowKey = vi.fn(),
    opened = vi.fn(),
    menu = vi.fn();
  try {
    act(() =>
      root.render(
        <CollectionList grid columns={2}>
          <CollectionRow
            name="Collection"
            icon={null}
            iconInteractive="navigation"
            onKeyDown={rowKey}
            thumbnail={
              <PreviewSurface
                actions={<button onClick={menu}>More actions</button>}
              >
                <button onClick={opened}>Open collection</button>
              </PreviewSurface>
            }
          />
        </CollectionList>,
      ),
    );
    const [openButton, menuButton] = host.querySelectorAll("button");
    expect(menuButton.closest('[aria-hidden="true"], [inert]')).toBeNull();
    expect(host.querySelector("button button")).toBeNull();
    act(() =>
      openButton.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      ),
    );
    expect(rowKey).toHaveBeenCalledOnce();
    act(() =>
      menuButton.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      ),
    );
    expect(rowKey).toHaveBeenCalledOnce();
    act(() => menuButton.click());
    expect(menu).toHaveBeenCalledOnce();
    expect(opened).not.toHaveBeenCalled();
    act(() => openButton.click());
    expect(opened).toHaveBeenCalledOnce();
  } finally {
    act(() => root.unmount());
  }
});
