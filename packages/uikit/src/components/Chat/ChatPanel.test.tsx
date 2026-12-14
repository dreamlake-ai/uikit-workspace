// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ActivityTimeline,
  ChatComposer,
  ChatComposerChoice,
  ChatDecision,
  ChatEmpty,
  ChatHistory,
  ChatMessage,
  ChatPanel,
  ChatPanelAction,
  ChatPanelHeader,
  ChatResource,
  ChatTranscript,
  type ChatActivityItem,
} from "./legacy";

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
});
const button = (selector: string) =>
  host.querySelector<HTMLButtonElement>(selector)!;
const key = async (
  element: HTMLElement,
  value: string,
  init: KeyboardEventInit = {},
) => {
  const event = new KeyboardEvent("keydown", {
    key: value,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  await act(async () => {
    element.dispatchEvent(event);
  });
  return event;
};
const click = async (element: HTMLElement) => act(async () => element.click());

it("keeps the history list in the panel, preserves the host draft and scroll, and restores the history trigger", async () => {
  const onPick = vi.fn();
  const onExpand = vi.fn();
  const onPrompt = vi.fn();
  function Conversation() {
    const [history, setHistory] = useState(false);
    return (
      <ChatPanel
        header={
          <ChatPanelHeader
            title="PR review"
            leading={
              <ChatPanelAction
                label="History"
                icon="H"
                onClick={() => setHistory(!history)}
              />
            }
          />
        }
        view={history ? "history" : "conversation"}
        composerInHistory
        composer={
          <ChatComposer>
            <span tabIndex={0} onPointerDown={onPrompt}>
              Custom control
            </span>
            <textarea aria-label="Host draft" defaultValue="检查结果" />
          </ChatComposer>
        }
        history={
          <ChatHistory
            selectedId="current"
            onBack={() => setHistory(false)}
            onSelect={onPick}
            groups={[
              {
                id: "open",
                label: "Open sessions",
                actions: (
                  <button type="button" onClick={onExpand}>
                    Expand sessions
                  </button>
                ),
                items: [
                  { id: "current", title: "PR review" },
                  { id: "busy", title: "Busy session", disabled: true },
                  { id: "other", title: "Earlier notes" },
                ],
              },
            ]}
          >
            <p>Only available sessions can be opened.</p>
          </ChatHistory>
        }
      >
        <ChatEmpty
          aria-label="Suggestions"
          className="starters"
          title="What can I help with?"
          prompts={[{ id: "results", label: "Check test results" }]}
          onPrompt={onPrompt}
        />
      </ChatPanel>
    );
  }
  await act(async () => root.render(<Conversation />));
  const body = host.querySelector<HTMLElement>("[data-chat-panel-body]")!;
  body.scrollTop = 54;
  await click(button(".starters button"));
  expect(onPrompt).toHaveBeenCalledWith("results");
  const editor = host.querySelector("textarea")!;
  editor.setSelectionRange(1, 3);
  const trigger = button('[aria-label="History"]');
  trigger.focus();
  await click(trigger);
  expect(
    host
      .querySelector("[data-chat-panel-conversation]")
      ?.hasAttribute("hidden"),
  ).toBe(true);
  expect(
    host.querySelector("[data-chat-panel-composer]")?.hasAttribute("hidden"),
  ).toBe(false);
  expect(editor.closest("fieldset:disabled")).not.toBeNull();
  expect(
    host.querySelector("[data-chat-panel-composer]")?.hasAttribute("inert"),
  ).toBe(true);
  expect(
    host
      .querySelector("[data-chat-panel-composer] [tabindex='0']")
      ?.closest("[data-chat-panel-composer][inert]"),
  ).not.toBeNull();
  const group = host.querySelector(
    '[role="group"][aria-label="Open sessions"]',
  )!;
  const heading = group.querySelector("h3")!;
  const expand = heading.parentElement!.querySelector("button")!;
  expect(expand.textContent).toBe("Expand sessions");
  await click(expand);
  expect(onExpand).toHaveBeenCalledOnce();
  expect(onPick).not.toHaveBeenCalled();
  expect(document.activeElement?.textContent).toContain("PR review");
  await key(document.activeElement as HTMLElement, "ArrowDown");
  expect(document.activeElement?.textContent).toBe("Earlier notes");
  await click(document.activeElement as HTMLElement);
  expect(onPick).toHaveBeenCalledWith("other");
  await key(document.activeElement as HTMLElement, "Escape");
  expect(host.querySelector("[data-chat-history]")).toBeNull();
  expect(document.activeElement).toBe(trigger);
  expect(host.querySelector("textarea")).toBe(editor);
  expect([
    editor.value,
    editor.selectionStart,
    editor.selectionEnd,
    body.scrollTop,
  ]).toEqual(["检查结果", 1, 3, 54]);
});

it("routes composer input, send and stop through host callbacks and respects IME and multiline input", async () => {
  const send = vi.fn(),
    stop = vi.fn(),
    change = vi.fn();
  const view = (busy = false, disabled = false) => (
    <ChatComposer
      value="测试"
      onValueChange={change}
      onSend={send}
      onStop={stop}
      busy={busy}
      disabled={disabled}
    />
  );
  await act(async () => root.render(view()));
  const input = host.querySelector("textarea")!;
  const setValue = Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    "value",
  )!.set!;
  await act(async () => {
    setValue.call(input, "测试完成");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(change).toHaveBeenCalledWith("测试完成");
  expect(
    (await key(input, "Enter", { isComposing: true })).defaultPrevented,
  ).toBe(false);
  expect((await key(input, "Enter", { keyCode: 229 })).defaultPrevented).toBe(
    false,
  );
  expect((await key(input, "Enter", { shiftKey: true })).defaultPrevented).toBe(
    false,
  );
  expect(send).not.toHaveBeenCalled();
  expect((await key(input, "Enter")).defaultPrevented).toBe(true);
  expect(send).toHaveBeenCalledTimes(1);
  await act(async () => root.render(view(true)));
  expect(host.querySelector('[aria-label="Send message"]')).toBeNull();
  await click(button('[aria-label="Stop response"]'));
  expect(stop).toHaveBeenCalledOnce();
  await act(async () => root.render(view(false, true)));
  await key(input, "Enter");
  expect(send).toHaveBeenCalledTimes(1);
});

it("keeps the context on the first draft line through scrolling, keyboard focus and a shorter draft", async () => {
  const context = <button type="button">Release</button>;
  const view = (value: string) => (
    <ChatComposer context={context} value={value} onValueChange={() => {}} />
  );
  await act(async () => root.render(view("More than one line\n".repeat(42))));
  const input = host.querySelector("textarea")!;
  const label = document.getElementById(
    input.getAttribute("aria-describedby")!,
  )!;
  expect(label.textContent).toBe("Release");
  input.scrollTop = 35;
  await act(async () => input.dispatchEvent(new Event("scroll")));
  expect(label.style.transform).toBe("translateY(-35px)");
  await act(async () => label.querySelector("button")!.focus());
  expect(input.scrollTop).toBe(0);
  expect(label.style.transform).toBe("translateY(0px)");
  input.scrollTop = 30;
  await act(async () => input.dispatchEvent(new Event("scroll")));
  input.scrollTop = 0;
  await act(async () => root.render(view("Short draft")));
  expect(label.style.transform).toBe("translateY(0px)");
  expect(host.querySelector("textarea")).toBe(input);
});

it("reserves a fixed gutter for an interactive context on every line", async () => {
  const render = (contextPlacement: "gutter" | "first-line") => (
    <ChatComposer
      value="first line\nsecond line"
      onValueChange={() => {}}
      context={<button>Workspace</button>}
      contextPlacement={contextPlacement}
    />
  );
  await act(async () => root.render(render("gutter")));
  const input = host.querySelector("textarea")!;
  const label = document.getElementById(
    input.getAttribute("aria-describedby")!,
  )!;
  expect(input.style.paddingInlineStart).toMatch(/px$/);
  expect(input.style.textIndent).toBe("");
  input.scrollTop = 30;
  await act(async () => input.dispatchEvent(new Event("scroll")));
  expect(label.style.transform).toBe("");
  await act(async () => root.render(render("first-line")));
  expect(input.style.paddingInlineStart).toBe("");
  expect(input.style.textIndent).toMatch(/px$/);
  expect(label.style.transform).toBe("translateY(-30px)");
});

it("opens composer choices and rich results in place, and gates approval buttons by capability and saved status", async () => {
  const choose = vi.fn(),
    open = vi.fn(),
    allow = vi.fn(),
    deny = vi.fn();
  const view = (busy = false, readOnly = false) => (
    <ChatPanel
      composer={
        <ChatComposer
          value=""
          onValueChange={() => {}}
          toolbar={
            <ChatComposerChoice
              label="Access"
              value="read"
              options={[
                { value: "read", label: "Read only" },
                { value: "ask", label: "Ask first" },
              ]}
              onValueChange={choose}
            />
          }
        />
      }
    >
      <ChatTranscript>
        <ChatMessage
          role="assistant"
          appearance="conversation"
          attachments={<ChatResource title="Unit report" onOpen={open} />}
        >
          The browser report needs approval.
          <ChatDecision
            title="Retry download?"
            allowLabel="Approve"
            allowDisabled
            onAllow={allow}
            onDeny={deny}
            busy={busy}
            readOnly={readOnly}
          />
        </ChatMessage>
      </ChatTranscript>
    </ChatPanel>
  );
  await act(async () => root.render(view()));
  const current = button('[aria-label="Access, Read only"]');
  await click(current);
  const options = host.querySelector('[role="menu"][aria-label="Access"]')!;
  await click(options.querySelectorAll("button")[1]);
  expect(choose).toHaveBeenCalledWith("ask");
  expect(document.activeElement).toBe(current);
  await click(current);
  await key(current, "Escape");
  expect(host.querySelector('[role="menu"][aria-label="Access"]')).toBeNull();
  expect(
    document.querySelector('[role="dialog"],[aria-modal="true"]'),
  ).toBeNull();
  const buttons = Array.from(host.querySelectorAll("button"));
  await click(buttons.find((el) => el.textContent === "Unit report")!);
  expect(open).toHaveBeenCalledOnce();
  const approve = buttons.find((el) => el.textContent === "Approve")!;
  await click(approve);
  expect(approve.disabled).toBe(true);
  expect(allow).not.toHaveBeenCalled();
  const denyButton = buttons.find((el) => el.textContent === "Deny")!;
  await click(denyButton);
  expect(deny).toHaveBeenCalledOnce();
  await act(async () => root.render(view(true)));
  expect(denyButton.disabled).toBe(true);
  await act(async () => root.render(view(false, true)));
  expect(
    host.querySelector('[aria-label="Retry download?"] button'),
  ).toBeNull();
  expect(host.textContent).toContain("Recorded as awaiting approval");
});

it("keeps a running tool attached to its original row through completion and nested agent selection", async () => {
  const items: ChatActivityItem[] = [
    { id: "parent", kind: "agent", label: "Review", status: "running" },
    {
      id: "child",
      kind: "agent",
      parentId: "parent",
      label: "Build",
      detail: "Checking the build report.",
      status: "running",
    },
    {
      id: "tool",
      kind: "tool",
      parentId: "child",
      label: "Read results",
      detail: "Fetching the published test results.",
      status: "running",
      progress: "2 of 3",
    },
    {
      id: "other",
      kind: "tool",
      parentId: "parent",
      label: "Read changes",
      status: "failed",
    },
  ];
  const view = (records: ChatActivityItem[]) => (
    <ChatPanel>
      <ChatTranscript>
        <ActivityTimeline items={records} />
      </ChatTranscript>
    </ChatPanel>
  );
  await act(async () => root.render(view(items)));
  const tool = button('[aria-label="Read results, Running, 2 of 3"]');
  await click(tool);
  const region = host.querySelector<HTMLElement>(
    '[aria-label="Selected activity"]',
  )!;
  expect(document.activeElement).toBe(tool);
  expect(region.textContent).toContain("Called by Build");
  expect(region.querySelector('[aria-label="Agents"]')).toBeNull();
  await act(async () =>
    root.render(
      view(
        items.map((item) =>
          item.id === "tool"
            ? { ...item, status: "complete", detail: "31 checks passed." }
            : item,
        ),
      ),
    ),
  );
  expect(host.querySelector('[aria-label="Selected activity"]')).toBe(region);
  expect(region.textContent).toContain("31 checks passed.");
  await key(tool, "Escape");
  expect(host.querySelector("[data-chat-detail]")).toBeNull();
  expect(document.activeElement).toBe(tool);

  const turn = button('[data-slot="collapsible-trigger"]');
  await click(turn);
  const agent = button('[aria-label="Build, Running"]');
  expect(agent.closest("li")?.getAttribute("aria-level")).toBe("2");
  await click(agent);
  const agentDetail = host.querySelector("[data-chat-detail]")!;
  expect(agentDetail.querySelector("h3")?.textContent).toBe("Build");
  expect(agent.closest("li")?.contains(agentDetail)).toBe(true);
  expect(document.activeElement).toBe(agent);
  await click(agent);
  expect(host.querySelector("[data-chat-detail]")).toBeNull();
  expect(host.textContent).toContain("Read changesFailed");
  expect(
    host.querySelector('button[aria-label="Read changes, Failed"]'),
  ).toBeNull();
});

it("uses a checked inline radio menu, optional loading/error state and keyboard focus across disabled options", async () => {
  const notify = vi.fn();
  const pick = vi.fn();
  function Mode({
    loading = false,
    error,
  }: {
    loading?: boolean;
    error?: string;
  }) {
    const [open, setOpen] = useState(false);
    return (
      <ChatComposerChoice
        label="Permissions"
        icon="P"
        compact
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          notify(next);
        }}
        value="read"
        options={[
          {
            value: "read",
            label: "Read only",
            description: "Read project data.",
          },
          { value: "blocked", label: "Admin", disabled: true },
          { value: "ask", label: "Ask first" },
        ]}
        onValueChange={pick}
        loading={loading}
        error={error}
        description="Current scope"
        footer={<span>Updates this chat</span>}
      />
    );
  }
  await act(async () => root.render(<Mode loading />));
  const trigger = button('[aria-haspopup="menu"]');
  expect(trigger.getAttribute("aria-label")).toBe("Permissions, Read only");
  await key(trigger, "ArrowDown");
  expect(notify).toHaveBeenLastCalledWith(true);
  expect(host.querySelector('[aria-label="Back from Permissions"]')).toBeNull();
  expect(document.activeElement?.getAttribute("aria-checked")).toBe("true");
  expect(host.textContent).toContain("Loading choices…");
  expect(host.textContent).toContain("Updates this chat");
  await key(document.activeElement as HTMLElement, "End");
  expect(document.activeElement?.textContent).toBe("Ask first");
  await key(document.activeElement as HTMLElement, "ArrowDown");
  expect(document.activeElement?.getAttribute("aria-checked")).toBe("true");
  await key(document.activeElement as HTMLElement, "ArrowUp");
  expect(document.activeElement?.textContent).toBe("Ask first");
  await click(document.activeElement as HTMLElement);
  expect([pick.mock.calls[0], notify.mock.lastCall]).toEqual([
    ["ask"],
    [false],
  ]);
  expect(document.activeElement).toBe(trigger);
  await act(async () => root.render(<Mode error="Choices unavailable." />));
  await click(trigger);
  expect(host.querySelector('[role="status"]')?.textContent).toBe(
    "Choices unavailable.",
  );
  await key(document.activeElement as HTMLElement, "Escape");
  expect(host.querySelector('[role="menu"]')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it("keeps an empty choice on its trigger and closes it with the same button or Escape", async () => {
  await act(() =>
    root.render(
      <ChatComposerChoice
        label="Voice"
        value=""
        options={[]}
        onValueChange={() => {}}
        loading
      />,
    ),
  );
  const trigger = button('[aria-haspopup="menu"]');
  trigger.focus();
  await key(trigger, "ArrowDown");
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(host.querySelectorAll("button")).toHaveLength(1);
  expect(document.activeElement).toBe(trigger);
  await click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  await click(trigger);
  await key(trigger, "Escape");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});

it("opens its history, keeps the current conversation and draft, and returns focus after selection", async () => {
  const selected = vi.fn();
  const changed = vi.fn();
  await act(() =>
    root.render(
      <ChatPanel
        heading={{ title: "Release review" }}
        onViewChange={changed}
        historyList={{
          selectedId: "a",
          groups: [
            {
              id: "recent",
              label: "Recent",
              items: [{ id: "a", title: "Last review" }],
            },
          ],
          onSelect: selected,
        }}
        composer={<textarea aria-label="Draft" defaultValue="Keep this text" />}
      >
        Recorded answer
      </ChatPanel>,
    ),
  );
  const trigger = button('[aria-label="Recent conversations"]');
  const body = host.querySelector<HTMLElement>('[role="log"]')!;
  const field = host.querySelector("textarea")!;
  trigger.focus();
  await key(trigger, "ArrowDown");
  const row = button("[data-chat-history-row]");
  expect(document.activeElement).toBe(row);
  expect(field.closest("fieldset:disabled")).not.toBeNull();
  await click(row);
  expect(changed.mock.calls).toEqual([["history"], ["conversation"]]);
  expect(selected).toHaveBeenCalledWith("a");
  expect(host.querySelector('[role="log"]')).toBe(body);
  expect(host.querySelector("textarea")).toBe(field);
  expect(field.value).toBe("Keep this text");
  expect(document.activeElement).toBe(trigger);
});

it("leaves a controlled view and unavailable history actions with their host", async () => {
  const request = vi.fn();
  const historyList = {
    groups: [
      { id: "open", label: "Open", items: [{ id: "s", title: "Saved" }] },
    ],
  };
  await act(() =>
    root.render(<ChatPanel view="conversation" historyList={historyList} />),
  );
  expect(button('[aria-label="Recent conversations"]').disabled).toBe(true);
  await act(() =>
    root.render(
      <ChatPanel
        view="conversation"
        historyList={historyList}
        onViewChange={request}
      />,
    ),
  );
  await click(button('[aria-label="Recent conversations"]'));
  expect(request).toHaveBeenCalledWith("history");
  expect(host.querySelector("[data-chat-panel-history]")).toBeNull();
  await act(() =>
    root.render(
      <ChatPanel
        view="history"
        historyList={historyList}
        onViewChange={request}
      />,
    ),
  );
  expect(button("[data-chat-history-row]").disabled).toBe(true);
  expect(
    host.querySelector("[data-chat-panel-history]")?.textContent,
  ).not.toContain("Load");
  await key(button("[data-chat-history-back]"), "Escape");
  expect(request).toHaveBeenLastCalledWith("conversation");
});

it("windows supplied rows, reaches the last record, and replaces the view on a session change", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  const height = vi
    .spyOn(HTMLElement.prototype, "offsetHeight", "get")
    .mockReturnValue(48);
  const viewport = vi
    .spyOn(HTMLElement.prototype, "clientHeight", "get")
    .mockReturnValue(144);
  const extent = vi
    .spyOn(HTMLElement.prototype, "scrollHeight", "get")
    .mockReturnValue(240 * 48);
  const onScroll = vi.fn();
  const rows = Array.from({ length: 240 }, (_, index) => ({
    id: `a-${index}`,
  }));
  const render = (sessionKey: string, items: typeof rows) =>
    root.render(
      <ChatPanel
        sessionKey={sessionKey}
        followOutput={false}
        onBodyScroll={onScroll}
        transcript={{
          items,
          label: "Checks",
          estimatedItemHeight: 48,
          getKey: (item) => item.id,
          renderItem: (item) => <p data-row={item.id}>{item.id}</p>,
        }}
      />,
    );
  try {
    await act(() => render("a", rows));
    const pane = host.querySelector<HTMLElement>(
      '[role="log"][aria-label="Checks"]',
    )!;
    expect(host.querySelector('[data-row="a-0"]')).not.toBeNull();
    expect(host.querySelectorAll("[data-row]").length).toBeLessThan(20);
    expect(host.querySelector('[data-row="a-239"]')).toBeNull();
    await act(() => {
      pane.scrollTop = 48 * 237;
      pane.dispatchEvent(new Event("scroll"));
    });
    expect(host.querySelector('[data-row="a-239"]')).not.toBeNull();
    expect(host.querySelector('[data-row="a-0"]')).toBeNull();
    expect(onScroll).toHaveBeenCalled();
    await act(() => render("b", [{ id: "b-0" }]));
    expect(host.querySelector('[role="log"]')).not.toBe(pane);
    expect(host.querySelector('[data-row="b-0"]')).not.toBeNull();
  } finally {
    extent.mockRestore();
    viewport.mockRestore();
    height.mockRestore();
    vi.unstubAllGlobals();
  }
});
