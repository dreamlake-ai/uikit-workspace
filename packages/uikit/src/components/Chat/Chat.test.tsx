// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ActivityTimeline,
  AgentTree,
  ChatComposer,
  ChatPanel,
  ChatTranscript,
  ReasoningBlock,
  ToolCall,
  type ChatActivityItem,
} from "./legacy";

let host: HTMLDivElement;
let root: Root;
const failed: ChatActivityItem = {
  id: "call",
  kind: "tool",
  label: "Read tests",
  status: "failed",
  detail: "Report expired.",
};
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
    { width: 100, height: 30 },
  ] as any);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

it("keeps attention visible and returns focus to the call after reading an updated result", async () => {
  const view = (item: ChatActivityItem) => (
    <ActivityTimeline
      items={[
        item,
        { id: "done", kind: "agent", label: "PR reviewer", status: "complete" },
      ]}
    />
  );
  await act(async () => root.render(view(failed)));
  const trigger = Array.from(host.querySelectorAll("button")).find((button) =>
    button.textContent?.includes("Read tests"),
  )!;
  expect(trigger.getAttribute("aria-label")).toBe("Read tests, Failed");
  trigger.focus();
  await act(async () => trigger.click());
  const detail = host.querySelector(
    '[role="region"][aria-label="Selected activity"]',
  )!;
  expect(
    document.querySelector('[role="dialog"], [aria-modal="true"]'),
  ).toBeNull();
  expect(detail.textContent).toContain("Report expired.");
  await act(async () =>
    root.render(view({ ...failed, detail: "Replacement report available." })),
  );
  expect(detail.textContent).toContain("Replacement report available.");
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(detail.querySelector("[data-chat-back]")).toBeNull();
  expect(document.activeElement).toBe(trigger);
  await act(async () =>
    detail.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
  expect(host.querySelector("[data-chat-detail]")).toBeNull();
  await act(async () =>
    root.render(view({ ...failed, detail: "Second update." })),
  );
  expect(host.querySelector("[data-chat-detail]")).toBeNull();
});

it("restores the panel viewport through a nested transcript without scrolling the page", async () => {
  await act(async () =>
    root.render(
      <ChatPanel followOutput={false}>
        <ChatTranscript>
          <ActivityTimeline items={[failed]} />
        </ChatTranscript>
      </ChatPanel>,
    ),
  );
  const viewport = host.querySelector<HTMLElement>("[data-chat-viewport]")!;
  viewport.style.overflowY = "auto";
  Object.defineProperties(viewport, {
    scrollHeight: { value: 800 },
    clientHeight: { value: 200 },
  });
  viewport.scrollTop = 75;
  host.scrollTop = 19;
  const trigger = host.querySelector<HTMLButtonElement>(
    '[aria-label="Read tests, Failed"]',
  )!;
  await act(async () => trigger.click());
  viewport.scrollTop = 380;
  await act(async () => trigger.click());
  await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
  expect(viewport.scrollTop).toBe(75);
  expect(host.scrollTop).toBe(19);
});

it("uses explicit links and retains every agent in a broken hierarchy", async () => {
  const agents = [
    ["a", "b"],
    ["b", "a"],
    ["c", "lost"],
    ["d", "c"],
  ].map(
    ([id, parentId]): ChatActivityItem => ({
      id,
      parentId,
      kind: "agent",
      label: id,
      status: "complete",
    }),
  );
  await act(async () => root.render(<AgentTree items={agents} />));
  expect(host.querySelectorAll("li")).toHaveLength(4);
  expect(host.querySelectorAll("[data-chat-parent-guide]")).toHaveLength(1);
  expect(host.textContent).toContain("Child of c");
});

it("retains manual tool expansion during updates; saved controls stay disabled", async () => {
  const view = (detail: string) => (
    <>
      <ToolCall item={{ ...failed, detail }} />
      <ChatComposer readOnly>
        <button>Send</button>
      </ChatComposer>
    </>
  );
  await act(async () => root.render(view("First result")));
  const toggle = host.querySelector("button")!;
  await act(async () => toggle.click());
  await act(async () => root.render(view("Final result")));
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(host.textContent).toContain("Final result");
  expect(host.querySelector("fieldset")?.disabled).toBe(true);
  expect(host.querySelector("[inert] button")?.textContent).toBe("Send");
});

it("keeps a custom interrupted summary in source order and exposes one detail action", async () => {
  const items: ChatActivityItem[] = [
    { id: "start", kind: "summary", label: "Started", status: "complete" },
    failed,
    {
      id: "stop",
      kind: "summary",
      label: "Interrupted",
      status: "interrupted",
    },
  ];
  const onSelect = vi.fn();
  await act(async () =>
    root.render(
      <ActivityTimeline
        items={items}
        onSelect={onSelect}
        renderSummary={(item) =>
          item.id === "stop" ? <p>Review stopped before the retry.</p> : null
        }
      />,
    ),
  );
  expect(host.querySelector('[role="group"]')).toBeNull();
  expect(host.textContent).toContain("Interrupted");
  await act(async () =>
    host.querySelector<HTMLButtonElement>('[aria-expanded="false"]')!.click(),
  );
  const group = host.querySelector('[aria-label="Work details"]')!;
  expect(group.textContent).toMatch(/Started.*Read tests.*Review stopped/s);
  expect(host.textContent?.match(/Review stopped/g)).toHaveLength(1);
  await act(async () =>
    group
      .querySelector<HTMLButtonElement>('[aria-label="Inspect Interrupted"]')!
      .click(),
  );
  expect(onSelect).toHaveBeenCalledWith(items[2]);
});

it("renders an empty, disabled, read-only input in a saved conversation", async () => {
  await act(async () => root.render(<ChatComposer />));
  const input = host.querySelector("textarea")!;
  expect([input.disabled, input.readOnly, input.value]).toEqual([
    true,
    true,
    "",
  ]);
  input.value = "draft";
  await act(async () => root.render(<ChatComposer />));
  expect(input.value).toBe("");
});

it("shows independent running calls and progress while the details are folded", async () => {
  const first: ChatActivityItem = {
    id: "a",
    kind: "tool",
    label: "Read log",
    detail: "Fetching the build log.",
    status: "running",
  };
  const second: ChatActivityItem = {
    id: "b",
    kind: "tool",
    label: "Check history",
    detail: "Reading saved test runs.",
    status: "running",
    progress: "2 of 3 views",
  };
  await act(async () =>
    root.render(<ActivityTimeline items={[first, second]} />),
  );
  expect(host.querySelector('[aria-label="Read log, Running"]')).not.toBeNull();
  expect(
    host.querySelector('[aria-label="Check history, Running, 2 of 3 views"]'),
  ).not.toBeNull();

  await act(async () =>
    root.render(
      <ActivityTimeline items={[{ ...first, status: "complete" }, second]} />,
    ),
  );
  expect(
    host.querySelector('[aria-label="Read log, Complete"]')?.closest("[inert]"),
  ).not.toBeNull();
  const toggle = host.querySelector<HTMLButtonElement>(
    '[aria-expanded="false"]',
  )!;
  await act(async () => toggle.click());
  const details = host.querySelector('[role="group"]')!;
  expect(details.textContent).toMatch(/Read log.*Check history/s);
  await act(async () => toggle.click());
  expect(
    host
      .querySelector('[data-slot="collapsible-content"]')
      ?.hasAttribute("inert"),
  ).toBe(true);
  expect(
    host
      .querySelector('[aria-label="Check history, Running, 2 of 3 views"]')
      ?.closest("[inert]"),
  ).toBeNull();
});

it("keeps the collapsed excerpt readable before its separately named action", async () => {
  await act(async () =>
    root.render(
      <ReasoningBlock
        summary="Checked the unit test report"
        toggleLabels={{ show: "Show summary", hide: "Hide summary" }}
      >
        18 tests passed.
      </ReasoningBlock>,
    ),
  );
  const excerpt = host.querySelector("[data-reasoning-preview]")!;
  const trigger = host.querySelector<HTMLButtonElement>("button")!;
  expect(excerpt.nextElementSibling).toBe(trigger);
  expect(trigger.textContent).toBe("Show summary");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  await act(async () => trigger.click());
  expect(trigger.textContent).toBe("Hide summary");
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
});

it("keeps public summary status and notes visible and lets a parent control its disclosure", async () => {
  const change = vi.fn();
  const draw = (open: boolean, alwaysOpen = false) => (
    <ReasoningBlock
      summary="Checked tests"
      open={open}
      onOpenChange={change}
      alwaysOpen={alwaysOpen}
      toggleLabels={{ show: "Show summary", hide: "Hide summary" }}
      status="Summary interrupted"
      note="The provider withheld part of this summary."
    >
      Two tests passed.
    </ReasoningBlock>
  );
  await act(async () => root.render(draw(false)));
  const trigger = host.querySelector("button")!;
  expect(host.querySelector('[role="status"]')?.textContent).toBe(
    "Summary interrupted",
  );
  expect(host.textContent).toContain("The provider withheld part");
  expect(host.textContent).not.toContain("Two tests passed.");
  await act(async () => trigger.click());
  expect(change).toHaveBeenCalledWith(true);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  await act(async () => root.render(draw(true)));
  expect(trigger.getAttribute("aria-label")).toBe("Hide summary");
  expect(
    host.querySelector('[role="region"][aria-label="Shared summary"]')
      ?.textContent,
  ).toBe("Two tests passed.");
  await act(async () => root.render(draw(false, true)));
  expect(host.querySelector("button")).toBeNull();
  expect(host.textContent).toContain("Two tests passed.");
});

it("reveals each agent's public detail under its own tree row and retains host-controlled selection", async () => {
  const parent: ChatActivityItem = {
    id: "a",
    kind: "agent",
    label: "Reviewer",
    status: "running",
    detail: "Reading the PR.",
  };
  const child: ChatActivityItem = {
    id: "b",
    parentId: "a",
    kind: "agent",
    label: "Test reader",
    status: "complete",
    detail: "18 passed.",
  };
  const custom = vi.fn((item: ChatActivityItem) => <p>{item.label} report</p>);
  await act(() =>
    root.render(<AgentTree items={[parent, child]} renderDetail={custom} />),
  );
  expect(custom).not.toHaveBeenCalled();
  const trigger = host.querySelector<HTMLButtonElement>(
    '[aria-label="Test reader, Complete"]',
  )!;
  await act(() => trigger.click());
  expect(custom).toHaveBeenCalledWith(child);
  expect(
    trigger.closest("li")?.querySelector("[data-chat-detail]")?.textContent,
  ).toContain("18 passed.");
  expect(document.activeElement).toBe(trigger);
  await act(() => trigger.click());
  expect(host.querySelector("[data-chat-detail]")).toBeNull();

  const notify = vi.fn();
  await act(() =>
    root.render(
      <AgentTree items={[parent, child]} selectedId="b" onSelect={notify} />,
    ),
  );
  const controlled = host.querySelector<HTMLButtonElement>(
    '[aria-label="Test reader, Complete"]',
  )!;
  expect(controlled.getAttribute("aria-current")).toBe("true");
  await act(() => controlled.click());
  expect(notify).toHaveBeenCalledWith(child);
  expect(host.querySelector("[data-chat-detail]")).toBeNull();
});

it("closes the inner tool first when Escape comes from its content", async () => {
  await act(() =>
    root.render(
      <ActivityTimeline
        items={[failed]}
        renderDetail={() => (
          <ToolCall
            item={{ ...failed, id: "attachment", label: "Inspect output" }}
          />
        )}
      />,
    ),
  );
  const outer = host.querySelector<HTMLButtonElement>(
    '[aria-label="Read tests, Failed"]',
  )!;
  await act(() => outer.click());
  const inner = host.querySelector<HTMLButtonElement>(
    '[aria-label="Inspect output, Failed"]',
  )!;
  await act(() => inner.click());
  expect(host.querySelectorAll("[data-chat-detail]")).toHaveLength(2);
  await act(() =>
    inner.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  expect(inner.getAttribute("aria-expanded")).toBe("false");
  expect(outer.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(inner);
  await act(() =>
    inner.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  expect(outer.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(outer);
});

it("keeps status-only work as text and resolves a potential host result only on selection", async () => {
  const item: ChatActivityItem = {
    id: "agent",
    kind: "agent",
    status: "running",
    label: "Browser test reader",
  };
  await act(() => root.render(<ActivityTimeline items={[item]} />));
  expect(host.textContent).toContain("Browser test readerRunning");
  expect(host.querySelector("button")).toBeNull();
  await act(() => root.render(<AgentTree items={[item]} />));
  expect(host.textContent).toContain("Browser test readerRunning");
  expect(host.querySelector("button")).toBeNull();

  const renderDetail = vi.fn(() => undefined);
  for (const Component of [ActivityTimeline, AgentTree]) {
    renderDetail.mockClear();
    await act(() =>
      root.render(<Component items={[item]} renderDetail={renderDetail} />),
    );
    const trigger = host.querySelector<HTMLButtonElement>(
      '[aria-label="Browser test reader, Running"]',
    )!;
    expect(renderDetail).not.toHaveBeenCalled();
    await act(() => trigger.click());
    expect(renderDetail).toHaveBeenCalledWith(item);
    expect(host.querySelector("[data-chat-detail]")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
  }
});
