// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  AgentChatToolbar,
  ChatComposer,
  ChatComposerChoice,
  ChatHistory,
  ChatPanel,
  ChatPanelHeader,
  ChatPlayback,
} from "./legacy";

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});
function button(label: string) {
  return container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
}
function key(target: Element, key: string) {
  return act(() => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  });
}

it("uses the native plain title and close action before a conversation becomes a tab", async () => {
  const close = vi.fn();
  await act(() =>
    root.render(
      <ChatPanelHeader
        title="New conversation"
        titleAction={<button onClick={close}>Close draft</button>}
      />,
    ),
  );
  expect(
    container.querySelector("[data-agent-session-title]")?.textContent,
  ).toBe("New conversation");
  await act(() => container.querySelector("button")!.click());
  expect(close).toHaveBeenCalledOnce();
  const props = {
    value: "a",
    onValueChange: vi.fn(),
    tabs: [
      {
        value: "a",
        label: "PR review",
        labelContent: <span data-tab-id="a">PR review</span>,
        title: "Which PRs are open?",
        closable: true,
      },
    ],
  };
  await act(() =>
    root.render(<ChatPanelHeader tabs={props} title="New conversation" />),
  );
  expect(
    container.querySelector("[data-agent-tabs] [role=tab] [data-tab-id=a]"),
  ).not.toBeNull();
  expect(container.querySelector("[data-agent-session-title]")).toBeNull();
});

it("keeps an open permission popup inside the current panel and clears it before history can act", async () => {
  const choose = vi.fn();
  const show = (view: "history" | "conversation") => (
    <ChatPanel
      view={view}
      composerInHistory
      history={<p>Saved conversations</p>}
      composer={
        <ChatComposerChoice
          compact
          label="Access"
          value="read"
          options={[
            { value: "read", label: "Read only" },
            { value: "write", label: "Full access" },
          ]}
          onValueChange={choose}
        />
      }
    />
  );
  await act(() => root.render(show("conversation")));
  const trigger = button("Access, Read only");
  await key(trigger, "ArrowDown");
  const popup = container.querySelector<HTMLElement>("[data-chat-popup]")!;
  expect(popup.parentElement).toBe(
    container.querySelector("[data-chat-panel]"),
  );
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Read only");
  await key(document.activeElement!, "End");
  await key(document.activeElement!, "Escape");
  expect(document.activeElement).toBe(trigger);
  expect(choose).not.toHaveBeenCalled();
  await act(() => trigger.click());
  await act(() => root.render(show("history")));
  expect(container.querySelector("[data-chat-popup]")).toBeNull();
  expect(trigger.disabled).toBe(true);
  await act(() => root.render(show("conversation")));
  expect(container.querySelector("[data-chat-popup]")).toBeNull();
  expect(trigger.disabled).toBe(false);
});

it("dismisses only volume on an outside press, or on Escape returns focus to its speaker", async () => {
  const stop = vi.fn();
  await act(() =>
    root.render(
      <ChatPanel>
        <ChatPlayback
          status="paused"
          open
          onPlay={vi.fn()}
          onStop={stop}
          volume={0.5}
          onVolumeChange={vi.fn()}
        />
      </ChatPanel>,
    ),
  );
  const speaker = button("Adjust reply volume");
  await act(() => speaker.click());
  expect(document.activeElement?.getAttribute("role")).toBe("slider");
  await key(document.activeElement!, "Escape");
  expect(speaker.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(speaker);
  await act(() => speaker.click());
  await act(() =>
    document.body.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true }),
    ),
  );
  expect(container.querySelector("[data-chat-popup]")).toBeNull();
  expect(
    container.querySelector("[data-chat-playback-options]"),
  ).not.toBeNull();
  expect(stop).not.toHaveBeenCalled();
});

it("shares one travelling hover fill between history rows and clears it for selection and touch", async () => {
  await act(() =>
    root.render(
      <ChatHistory
        selectedId="three"
        onSelect={vi.fn()}
        groups={[
          {
            id: "past",
            label: "Recent",
            items: [
              { id: "one", title: "PR review" },
              { id: "two", title: "CI results" },
              { id: "three", title: "Notes" },
            ],
          },
        ]}
      />,
    ),
  );
  const rows = container.querySelectorAll("[data-chat-history-row]");
  const hover = async (target: Element, pointerType: string) => {
    await act(() => {
      const e = new MouseEvent("pointermove", { bubbles: true });
      Object.defineProperty(e, "pointerType", { value: pointerType });
      target.dispatchEvent(e);
    });
  };
  expect(container.querySelector("[data-uikit-hover-slider]")).toBeNull();
  await hover(rows[0], "mouse");
  const slider = container.querySelector("[data-uikit-hover-slider]");
  expect(slider?.hasAttribute("data-ready")).toBe(true);
  await hover(rows[1], "mouse");
  expect(container.querySelector("[data-uikit-hover-slider]")).toBe(slider);
  await hover(rows[2], "mouse");
  expect(slider?.hasAttribute("data-ready")).toBe(false);
  await hover(rows[0], "touch");
  expect(slider?.hasAttribute("data-ready")).toBe(false);
});

it("mounts a standalone option above the editor and enforces a disabled ancestor before the next event", async () => {
  const choose = vi.fn();
  await act(() =>
    root.render(
      <fieldset>
        <ChatComposer
          value="Summarize the failing job."
          toolbar={
            <AgentChatToolbar>
              <ChatComposerChoice
                label="Access"
                value="read"
                onValueChange={choose}
                options={[
                  { value: "read", label: "Read only" },
                  { value: "full", label: "Full access" },
                ]}
              />
            </AgentChatToolbar>
          }
        />
      </fieldset>,
    ),
  );
  const trigger = button("Access, Read only");
  await act(() => trigger.click());
  const popup = container.querySelector("[data-chat-popup]")!;
  expect(popup.parentElement).toBe(
    container.querySelector("[data-chat-composer-root]"),
  );
  expect(popup.closest("[data-agent-toolbar]")).toBeNull();
  const option = button("Full access");
  await act(() => {
    container.querySelector("fieldset")!.inert = true;
    container.querySelector("fieldset")!.setAttribute("inert", "");
    option.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    option.click();
  });
  expect(choose).not.toHaveBeenCalled();
  expect(container.querySelector("[data-chat-popup]")).toBeNull();
});

it("keeps loading in the playback controls without adding a visible status row", async () => {
  const render = (status: "loading" | "playing") =>
    root.render(
      <ChatPlayback
        open
        status={status}
        onPlay={vi.fn()}
        onPause={vi.fn()}
        onStop={vi.fn()}
      />,
    );
  await act(() => render("loading"));
  const panel = container.querySelector("fieldset");
  const pause = button("Pause reading reply");
  expect(panel?.contains(pause)).toBe(true);
  expect(
    container
      .querySelector('[role="status"]:not([aria-hidden=true])')
      ?.classList.contains("sr-only"),
  ).toBe(true);
  await act(() => render("playing"));
  expect(container.querySelector("fieldset")).toBe(panel);
  expect(button("Pause reading reply")).toBe(pause);
  expect(
    container.querySelector('[role="status"]:not([aria-hidden=true])'),
  ).toBeNull();
});

it("docks playback outside the message row and respects nested focus", async () => {
  const dock = document.createElement("div");
  document.body.appendChild(dock);
  try {
    const play = vi.fn();
    const stop = vi.fn();
    await act(() =>
      root.render(
        <ChatPanel>
          <div data-chat-message-footer="">
            <ChatPlayback
              controlsHost={dock}
              status="idle"
              onPlay={play}
              onPause={vi.fn()}
              onStop={stop}
              volume={0.5}
              onVolumeChange={vi.fn()}
            />
          </div>
        </ChatPanel>,
      ),
    );
    const trigger = button("Read reply aloud");
    await act(() => trigger.click());
    expect(play).toHaveBeenCalledOnce();
    const options = dock.querySelector("[data-chat-playback-options]")!;
    expect(options.closest("[data-chat-message-footer]")).toBeNull();
    expect(document.activeElement).toBe(dock.querySelector("button"));
    await key(document.activeElement!, "Tab");
    expect(options.isConnected).toBe(true);
    const volume = dock.querySelector<HTMLButtonElement>(
      '[aria-label="Adjust reply volume"]',
    )!;
    await act(() => volume.click());
    expect(document.activeElement?.getAttribute("role")).toBe("slider");
    await key(document.activeElement!, "Escape");
    expect(document.activeElement).toBe(volume);
    expect(stop).not.toHaveBeenCalled();
    await key(volume, "Escape");
    expect(stop).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);
    expect(options.isConnected).toBe(false);
  } finally {
    dock.remove();
  }
});
