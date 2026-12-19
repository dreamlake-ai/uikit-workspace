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
    node.dispatchEvent(new WheelEvent("wheel", { deltaY: -1000 }));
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

async function scrollFixture(
  run: (fixture: {
    node: HTMLDivElement;
    content: HTMLElement;
    input: HTMLInputElement;
    button: HTMLButtonElement;
    api: ReturnType<typeof useChatScroll>;
    grow: (height: number) => void;
    resize: () => void;
  }) => void | Promise<void>,
) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let resize = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  let height = 2648;
  const client = vi
    .spyOn(HTMLElement.prototype, "clientHeight", "get")
    .mockReturnValue(584);
  const extent = vi
    .spyOn(HTMLElement.prototype, "scrollHeight", "get")
    .mockImplementation(() => height);
  let api!: ReturnType<typeof useChatScroll>;
  function Transcript() {
    api = useChatScroll();
    return (
      <div ref={api.container} tabIndex={0}>
        <p>Restored transcript</p>
        <input aria-label="Inline editor" />
        <button>Inspect output</button>
      </div>
    );
  }
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(() => root.render(<Transcript />));
    await run({
      node: api.container.current!,
      content: host.querySelector("p")!,
      input: host.querySelector("input")!,
      button: host.querySelector("button")!,
      api,
      grow: (next) => {
        height = next;
      },
      resize: () => resize(),
    });
  } finally {
    await act(() => root.unmount());
    host.remove();
    client.mockRestore();
    extent.mockRestore();
    vi.unstubAllGlobals();
  }
}

it("keeps following when a clamp and content growth coalesce before the scroll event", async () => {
  await scrollFixture(({ node, grow, resize }) => {
    expect(node.scrollTop).toBe(2064);
    // content-visibility resolves a smaller estimate, clamping the browser.
    // It then expands another section before the queued scroll event arrives.
    grow(1756);
    node.scrollTop = 1172;
    grow(9659);
    node.scrollTop = 636;
    node.dispatchEvent(new Event("scroll"));
    expect(node.scrollTop).toBe(9075);
    grow(10000);
    resize();
    expect(node.scrollTop).toBe(9416);
  });
});

it.each([
  "ArrowUp",
  "PageUp",
  "Home",
  "Shift+Space",
  "wheel",
  "touch",
  "scrollbar",
  "selection",
  "middle-button",
])(
  "%s input detaches even inside the bottom threshold and reattaches at the bottom",
  async (kind) => {
    await scrollFixture(({ node, content, grow, resize }) => {
      if (kind === "wheel")
        node.dispatchEvent(new WheelEvent("wheel", { deltaY: -8 }));
      else if (kind === "touch") node.dispatchEvent(new Event("touchstart"));
      else if (kind === "scrollbar" || kind === "middle-button")
        node.dispatchEvent(
          new MouseEvent("pointerdown", {
            button: kind === "middle-button" ? 1 : 0,
            bubbles: true,
          }),
        );
      else if (kind === "selection") {
        content.dispatchEvent(
          new MouseEvent("pointerdown", { button: 0, bubbles: true }),
        );
        document.dispatchEvent(new MouseEvent("pointermove", { buttons: 1 }));
        document.dispatchEvent(new MouseEvent("pointerup"));
      } else
        node.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: kind === "Shift+Space" ? " " : kind,
            shiftKey: kind === "Shift+Space",
            bubbles: true,
          }),
        );
      node.scrollTop = 2056;
      node.dispatchEvent(new Event("scroll"));
      grow(9659);
      resize();
      expect(node.scrollTop).toBe(2056);
      node.scrollTop = 9075;
      node.dispatchEvent(new Event("scroll"));
      grow(10000);
      resize();
      expect(node.scrollTop).toBe(9416);
    });
  },
);

it("does not infer scrolling from a text click, toolbar pointer, or nested editing key", async () => {
  await scrollFixture(({ node, content, input, button, grow, resize }) => {
    Object.defineProperty(node, "clientWidth", {
      configurable: true,
      value: 300,
    });
    for (const target of [node, content, button]) {
      target.dispatchEvent(
        new MouseEvent("pointerdown", { button: 0, bubbles: true }),
      );
      document.dispatchEvent(new MouseEvent("pointerup"));
    }
    button.dispatchEvent(
      new MouseEvent("pointerdown", { button: 1, bubbles: true }),
    );
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
    );
    grow(9659);
    resize();
    expect(node.scrollTop).toBe(9075);
  });
});

it("honors explicit pause for programmatic inspection and upward input cancels an anchor restore", async () => {
  await scrollFixture(({ api, node, content, grow, resize }) => {
    api.pause();
    node.scrollTop = 100;
    node.dispatchEvent(new Event("scroll"));
    grow(9659);
    resize();
    expect(node.scrollTop).toBe(100);
    const restore = api.preserveAnchor(content);
    node.dispatchEvent(
      new KeyboardEvent("keydown", { key: "PageUp", bubbles: true }),
    );
    const rect = content.getBoundingClientRect();
    vi.spyOn(content, "getBoundingClientRect").mockReturnValue({
      ...rect,
      top: 300,
    });
    restore();
    expect(node.scrollTop).toBe(100);
  });
});

it("removes document drag listeners when the transcript unmounts", async () => {
  const add = vi.spyOn(document, "addEventListener");
  const remove = vi.spyOn(document, "removeEventListener");
  try {
    await scrollFixture(({ content }) => {
      content.dispatchEvent(
        new MouseEvent("pointerdown", { button: 0, bubbles: true }),
      );
    });
    for (const type of ["pointermove", "pointerup", "pointercancel"]) {
      const registration = add.mock.calls.find(([event]) => event === type);
      expect(registration).toBeDefined();
      expect(remove).toHaveBeenCalledWith(type, registration![1]);
    }
  } finally {
    add.mockRestore();
    remove.mockRestore();
  }
});
