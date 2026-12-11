// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ChatDecision, ChatMessage, ChatResource } from "./index";
import { chatResourceHref } from "./chatResourceHref";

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

it("shows a user attachment before the bubble, attribution and time below, and copies exact source after confirmation", async () => {
  const source = "**31** unit checks passed.\n\n::memo[Review]";
  let finish!: () => void;
  const completion = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const copy = vi.fn(() => completion);
  const reply = vi.fn();
  await act(async () =>
    root.render(
      <ChatMessage
        role="user"
        source={source}
        sender="River"
        timestamp="10:30 AM"
        dateTime="2026-01-01T10:30:00Z"
        onCopyText={copy}
        onReply={reply}
        attachments={<ChatResource title="Report" />}
      >
        <strong>Visible summary</strong>
      </ChatMessage>,
    ),
  );
  const bubble = host.querySelector("[data-chat-user-bubble]")!;
  const files = host.querySelector("[data-chat-message-attachments]")!;
  expect(files.nextElementSibling).toBe(bubble);
  expect(bubble.textContent).toBe("Visible summary");
  const footer = bubble.nextElementSibling!;
  expect(
    footer.querySelector("[data-chat-message-signature]")?.textContent,
  ).toBe("10:30 AMRiver");
  expect(footer.querySelector("time")?.dateTime).toBe("2026-01-01T10:30:00Z");
  await act(async () =>
    host
      .querySelector<HTMLButtonElement>('[aria-label="Copy message"]')!
      .click(),
  );
  expect(copy).toHaveBeenCalledWith(source);
  expect(host.querySelector('[aria-label="Message copied"]')).toBeNull();
  await act(async () => finish());
  expect(host.querySelector('[aria-label="Message copied"]')).not.toBeNull();
  await act(async () =>
    host
      .querySelector<HTMLButtonElement>('[aria-label="Reply to this message"]')!
      .click(),
  );
  expect(reply).toHaveBeenCalledOnce();
});

it("reports clipboard failure, keeps archived actions inert and leaves absent sender unknown", async () => {
  const hostAction = vi.fn();
  const clipboard = vi.fn(async () => {
    throw new Error("Copy unavailable");
  });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: clipboard },
  });
  try {
    await act(async () =>
      root.render(
        <ChatMessage
          role="assistant"
          source="Read the checks"
          readOnly
          onReply={hostAction}
          onSpeak={hostAction}
          onFork={hostAction}
          onRewind={hostAction}
        />,
      ),
    );
    const buttons = host.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    await act(async () => buttons[0].click());
    expect(clipboard).toHaveBeenCalledWith("Read the checks");
    expect(host.querySelector('[role="status"]')?.textContent).toContain(
      "Could not copy.",
    );
    expect(host.querySelector("[data-chat-message-signature]")).toBeNull();
    expect(hostAction).not.toHaveBeenCalled();
  } finally {
    Reflect.deleteProperty(navigator, "clipboard");
  }
});

it("shows authorized resource links as native anchors and keeps rejected links and unknown approvals inert", async () => {
  const open = vi.fn(),
    allow = vi.fn();
  await act(async () =>
    root.render(
      <>
        <ChatResource
          title="Memo"
          kind="Note"
          href="/fortyfive/memos/abc"
          target="_blank"
          thumbnail={<span>Preview</span>}
          onOpen={open}
        />
        <ChatResource title="Blocked" href="javascript:void(0)" onOpen={open} />
        <ChatDecision
          title="Old approval"
          status="unknown"
          statusLabel="No recorded decision"
          onAllow={allow}
        />
      </>,
    ),
  );
  const links = host.querySelectorAll("a");
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute("href")).toBe("/fortyfive/memos/abc");
  expect(links[0].rel).toContain("noopener");
  expect(host.textContent).toContain("Preview");
  expect(host.textContent).toContain("No recorded decision");
  expect(host.querySelectorAll("button")).toHaveLength(0);
  for (const value of [
    "data:text/html,hello",
    "//unknown.test/path",
    "javascript:alert(1)",
    "https://a:b@example.com",
    "http:\\bad",
    "",
  ])
    expect(chatResourceHref(value)).toBeUndefined();
  for (const value of [
    "https://example.com/report",
    "http://localhost/report",
    "../notes/one",
    "#part",
  ])
    expect(chatResourceHref(value)).toBe(value);
});

it("renders Markdown and DreamLake directives through the same public message, with host services restricted to live mode", async () => {
  const source =
    "**Unit checks passed.**\n\n::artifact[release/report]\n\n:::col\nReview complete.\n:::\n";
  const render = vi.fn(() => <span>Authorized report</span>);
  const show = (readOnly: boolean) => (
    <ChatMessage
      role="assistant"
      source={source}
      sender="Build reviewer"
      readOnly={readOnly}
      renderDirective={render}
    />
  );
  await act(async () => root.render(show(true)));
  expect(host.querySelector("strong")?.textContent).toBe("Unit checks passed.");
  expect(host.textContent).toContain("release/report");
  expect(host.textContent).toContain("Review complete.");
  expect(render).not.toHaveBeenCalled();
  expect(host.querySelector("iframe,img")).toBeNull();
  await act(async () => root.render(show(false)));
  expect(host.textContent).toContain("Authorized report");
  expect(render).toHaveBeenCalled();
});
