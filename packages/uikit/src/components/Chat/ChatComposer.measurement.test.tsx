// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ChatComposer } from "./ChatComposer";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function render(
  title: string | null,
  placement: "first-line" | "gutter" = "first-line",
  children?: ReactNode,
) {
  await act(async () => {
    root.render(
      <ChatComposer
        context={title === null ? null : <span>{title}</span>}
        contextPlacement={placement}
        value="Draft"
      >
        {children}
      </ChatComposer>,
    );
  });
}

it("keeps observing the same elements through 40 equivalent context renders", async () => {
  const observe = vi.fn();
  const disconnect = vi.fn();
  const callbacks: (() => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
  await render("PR");
  const label = host.querySelector<HTMLElement>("[data-chat-editor-context]")!;
  const editor = host.querySelector("textarea")!;
  const rect = vi.spyOn(label, "getBoundingClientRect");
  for (let i = 0; i < 40; i++) await render("PR");
  expect(callbacks).toHaveLength(1);
  expect(observe.mock.calls).toEqual([[label], [editor]]);
  expect(disconnect).not.toHaveBeenCalled();
  expect(rect).not.toHaveBeenCalled();

  await render("Pull request");
  editor.style.fontSize = "20px";
  rect.mockReturnValue({ width: 96 } as DOMRect);
  callbacks[0]();
  expect(editor.style.textIndent).toBe("106px");
  expect(label.style.fontSize).toBe("20px");
  expect(callbacks).toHaveLength(1);

  await render("Pull request", "gutter");
  expect(editor.style.textIndent).toBe("");
  expect(editor.style.paddingInlineStart).toBe("106px");
  await render(null);
  expect(editor.style.paddingInlineStart).toBe("");
  expect(editor.hasAttribute("aria-describedby")).toBe(false);
  await render("PR", "first-line", <button>Custom editor</button>);
  expect(host.querySelector("textarea")).toBeNull();
  await render("PR");
  const newEditor = host.querySelector("textarea")!;
  expect(observe).toHaveBeenCalledWith(newEditor);
  expect(newEditor.style.textIndent).toMatch(/px$/);
});

it("measures a changed slot on render when ResizeObserver is unavailable", async () => {
  vi.stubGlobal("ResizeObserver", undefined);
  await render("PR");
  const label = host.querySelector<HTMLElement>("[data-chat-editor-context]")!;
  const editor = host.querySelector("textarea")!;
  editor.style.fontSize = "20px";
  vi.spyOn(label, "getBoundingClientRect").mockReturnValue({
    width: 96,
  } as DOMRect);
  await render("Pull request");
  expect(editor.style.textIndent).toBe("106px");
  expect(label.style.fontSize).toBe("20px");
});

it("follows a host font change at fixed dimensions and ignores neighboring receipts", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const style = document.createElement("style");
  style.textContent =
    "[data-large-font] textarea {font: 18px monospace; letter-spacing: 1px}";
  document.head.append(style);
  try {
    await render("PR", "gutter");
    const editor = host.querySelector("textarea")!;
    const label = host.querySelector<HTMLElement>(
      "[data-chat-editor-context]",
    )!;
    const rect = vi
      .spyOn(label, "getBoundingClientRect")
      .mockReturnValue({ width: 56 } as DOMRect);
    const computed = vi.spyOn(window, "getComputedStyle");
    const receipt = host.appendChild(document.createElement("article"));
    await act(async () => {
      receipt.dataset.status = "complete";
    });
    expect(computed).not.toHaveBeenCalled();
    expect(rect).not.toHaveBeenCalled();

    await act(async () => {
      host.dataset.largeFont = "";
    });
    expect(label.style.fontFamily).toBe("monospace");
    expect(label.style.fontSize).toBe("18px");
    expect(label.style.letterSpacing).toBe("1px");
    expect(editor.style.paddingInlineStart).toBe("65px");
    expect(rect).toHaveBeenCalledOnce();
  } finally {
    style.remove();
  }
});

it("skips layout reads for native sizing and restores the measured fallback", async () => {
  const supports = vi.fn(() => true);
  vi.stubGlobal("CSS", { supports });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const height = vi
    .spyOn(Element.prototype, "scrollHeight", "get")
    .mockReturnValue(105);
  const scroll = vi
    .spyOn(Element.prototype, "scrollTop", "get")
    .mockReturnValue(0);
  const update = async (value: string, nativeFieldSizing = true) => {
    await act(async () => {
      root.render(
        <ChatComposer
          value={value}
          context={<span>fortyfive</span>}
          nativeFieldSizing={nativeFieldSizing}
        />,
      );
    });
  };
  await update("A");
  scroll.mockClear();
  await update("Another");
  expect(height).not.toHaveBeenCalled();
  expect(scroll).not.toHaveBeenCalled();
  scroll.mockReturnValue(32);
  await act(async () => {
    host.querySelector("textarea")!.dispatchEvent(new Event("scroll"));
  });
  expect(
    host.querySelector<HTMLElement>("[data-chat-editor-context]")!.style
      .transform,
  ).toBe("translateY(-32px)");
  await update("Another", false);
  expect(host.querySelector("textarea")!.style.height).toBe("105px");
  await update("Another");
  expect(host.querySelector("textarea")!.style.height).toBe("");
  supports.mockReturnValue(false);
  await update("Fallback");
  expect(host.querySelector("textarea")!.style.height).toBe("105px");
});
