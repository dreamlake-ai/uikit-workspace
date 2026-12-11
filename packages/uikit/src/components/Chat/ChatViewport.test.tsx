// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ChatViewport, useChatScroll } from "./ChatViewport";

it("follows measured content, pauses before a wheel changes the offset, and resumes for a new conversation", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let observe = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        observe = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const host = document.createElement("div"),
    root = createRoot(host);
  let extent = 600;
  const height = vi
    .spyOn(HTMLElement.prototype, "clientHeight", "get")
    .mockReturnValue(200);
  const content = vi
    .spyOn(HTMLElement.prototype, "scrollHeight", "get")
    .mockImplementation(() => extent);
  try {
    const render = (sessionKey: string) => (
      <ChatViewport sessionKey={sessionKey}>
        <p>Recorded output</p>
      </ChatViewport>
    );
    await act(() => root.render(render("A")));
    const node = host.querySelector<HTMLElement>("[data-chat-viewport]")!;
    expect(node.scrollTop).toBe(400);
    node.dispatchEvent(new WheelEvent("wheel", { deltaY: -10 }));
    extent = 1000;
    observe();
    expect(node.scrollTop).toBe(400);
    node.scrollTop = 800;
    node.dispatchEvent(new Event("scroll"));
    extent = 1200;
    observe();
    expect(node.scrollTop).toBe(1000);
    const capture = vi.fn();
    node.addEventListener("scroll", capture, { once: true });
    extent = 1300;
    observe();
    expect(capture).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(capture).toHaveBeenCalledTimes(1);
    node.scrollTop = 100;
    node.dispatchEvent(new Event("scroll"));
    const notify = vi.fn();
    node.addEventListener("scroll", notify);
    await act(() => root.render(render("B")));
    expect(notify).toHaveBeenCalledTimes(1);
    expect(node.scrollTop).toBe(1100);
  } finally {
    await act(() => root.unmount());
    height.mockRestore();
    content.mockRestore();
    vi.unstubAllGlobals();
  }
});

it("restores the same row after prepending and discards a stale session restore", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let api!: ReturnType<typeof useChatScroll>;
  function List({ session }: { session: string }) {
    api = useChatScroll({ sessionKey: session, followOutput: false });
    return (
      <div ref={api.container}>
        <p data-chat-anchor="r1">Result</p>
      </div>
    );
  }
  const host = document.createElement("div"),
    root = createRoot(host);
  try {
    await act(() => root.render(<List session="A" />));
    const row = host.querySelector<HTMLElement>("p")!,
      pane = api.container.current!;
    const rect = (top: number) => ({
      top,
      bottom: top + 20,
      left: 0,
      right: 40,
      width: 40,
      height: 20,
      x: 0,
      y: top,
      toJSON: () => ({}),
    });
    let y = 15;
    vi.spyOn(row, "getBoundingClientRect").mockImplementation(() => rect(y));
    const restore = api.preserveAnchor(row);
    y = 155;
    restore();
    expect(pane.scrollTop).toBe(140);
    const stale = api.preserveAnchor(row);
    await act(() => root.render(<List session="B" />));
    y = 350;
    stale();
    expect(pane.scrollTop).toBe(140);
  } finally {
    await act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
