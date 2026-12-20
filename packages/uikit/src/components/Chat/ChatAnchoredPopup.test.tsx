// @vitest-environment jsdom
import { act, useRef } from "react";
import { createRoot } from "react-dom/client";
import { flip } from "@floating-ui/react";
import { expect, it, vi } from "vitest";
import { ChatAnchoredPopup } from "./ChatAnchoredPopup";

vi.mock("@floating-ui/react", async (original) => {
  const actual = await original<typeof import("@floating-ui/react")>();
  return { ...actual, flip: vi.fn(actual.flip) };
});

it.each(["block", "contents"])(
  "keeps the %s panel as action owner without using a boxless clipping boundary",
  async (display) => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.mocked(flip).mockClear();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const dismiss = vi.fn();
    function Fixture() {
      const anchor = useRef<HTMLButtonElement>(null);
      return (
        <section data-chat-panel="" style={{ display }}>
          <button ref={anchor}>Model</button>
          <ChatAnchoredPopup
            anchor={anchor}
            placement="top-start"
            onDismiss={dismiss}
          >
            <button>Choose model</button>
          </ChatAnchoredPopup>
        </section>
      );
    }
    try {
      await act(() => root.render(<Fixture />));
      const panel = host.querySelector<HTMLElement>("[data-chat-panel]")!;
      const popup = host.querySelector("[data-chat-popup]")!;
      expect(popup.parentElement).toBe(panel);
      const options = vi.mocked(flip).mock.calls.at(-1)?.[0];
      expect(typeof options).toBe("object");
      expect((options as { boundary?: Element }).boundary).toBe(
        display === "contents" ? undefined : panel,
      );
      await act(() => panel.setAttribute("inert", ""));
      expect(dismiss).toHaveBeenCalled();
      expect(host.querySelector("[data-chat-popup]")).toBeNull();
    } finally {
      await act(() => root.unmount());
      host.remove();
    }
  },
);
