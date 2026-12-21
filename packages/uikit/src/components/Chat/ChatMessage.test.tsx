// @vitest-environment jsdom
import { act, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ChatAttentionSummary,
  ChatDecision,
  ChatMessage,
  ChatResource,
} from "./legacy";
import { chatResourceHref } from "./chatResourceHref";
import { chatResourceStyles } from "./chatResourceStyles";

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

it("gives source-backed block requests available width while plain requests hug their text", async () => {
  await act(() =>
    root.render(
      <>
        <ChatMessage role="user" source="Plain request" />
        <ChatMessage
          role="user"
          source=":::row\nRich request\n:::"
          format="markdown"
        >
          <div style={{ width: "100%" }}>Rich request</div>
        </ChatMessage>
        <ChatMessage role="user" source="Decorated plain request" format="text">
          <span>Decorated plain request</span>
        </ChatMessage>
        <ChatMessage role="user" appearance="conversation">
          <div style={{ width: "100%" }}>Unsourced block</div>
        </ChatMessage>
      </>,
    ),
  );
  const bubbles = host.querySelectorAll("[data-chat-user-bubble]");
  expect(bubbles[0].classList.contains("w-fit")).toBe(true);
  expect(bubbles[0].classList.contains("w-full")).toBe(false);
  expect(bubbles[1].classList.contains("w-full")).toBe(true);
  expect(bubbles[1].classList.contains("w-fit")).toBe(false);
  expect(bubbles[2].classList.contains("w-fit")).toBe(true);
  expect(bubbles[2].classList.contains("w-full")).toBe(false);
  expect(bubbles[3].classList.contains("w-full")).toBe(true);
  expect(bubbles[3].classList.contains("w-fit")).toBe(false);
});

it("restores short requests without forced layout and measures natural content through a collapsed request", async () => {
  const sizes = new Map<Element, (height: number) => void>();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private target?: Element;
      constructor(
        private readonly report: (
          entries: { contentRect: { height: number } }[],
        ) => void,
      ) {}
      observe = (node: Element) => {
        this.target = node;
        sizes.set(node, (height) => this.report([{ contentRect: { height } }]));
      };
      disconnect = () => {
        if (this.target) sizes.delete(this.target);
      };
    },
  );
  const reads = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get");
  const source = "Which checks passed?";
  await act(() =>
    root.render(
      <>
        {Array.from({ length: 120 }, (_, id) => (
          <ChatMessage key={id} role="user" source={source} />
        ))}
        <ChatMessage
          role="user"
          format="markdown"
          source="[Read the report](/report)"
        />
      </>,
    ),
  );
  const message = host.querySelector("article")!;
  const clip = message.querySelector("[data-chat-user-text]")!;
  const natural = clip.firstElementChild!;
  const toggle = () =>
    message.querySelector<HTMLButtonElement>("[aria-controls]");
  expect(sizes.size).toBe(121);
  expect(sizes.has(natural)).toBe(true);
  expect(clip.classList.contains("max-h-60")).toBe(true);
  await act(() => {
    for (const notify of sizes.values()) notify(19);
  });
  expect(toggle()).toBeNull();
  expect(reads).not.toHaveBeenCalled();

  // A width or font change can turn a short request into a long one, then back.
  const resize = (height: number) => act(() => sizes.get(natural)!(height));
  await act(() => {
    sizes.get(natural)!(421);
    // The first frame with this layout must already contain the disclosure.
    expect(toggle()?.textContent).toBe("Show all");
    const original = toggle();
    sizes.get(natural)!(425);
    expect(toggle()).toBe(original);
  });
  expect(toggle()?.getAttribute("aria-controls")).toBe(clip.id);
  await act(() => toggle()!.click());
  expect(clip.classList.contains("max-h-60")).toBe(false);
  expect(toggle()?.textContent).toBe("Show less");
  await act(() => toggle()!.click());
  await resize(241);
  expect(toggle()).toBeNull();
  expect(clip.classList.contains("max-h-60")).toBe(false);

  const rich = host.querySelector("a[href]")!.closest("[data-chat-user-text]")!;
  await act(() => sizes.get(rich.firstElementChild!)!(700));
  expect(rich.classList.contains("max-h-60")).toBe(false);
  expect(rich.parentElement!.querySelector("[aria-controls]")).toBeNull();
  expect(reads).not.toHaveBeenCalled();
});

it("keeps the long-request toggle usable when ResizeObserver is unavailable", async () => {
  vi.stubGlobal("ResizeObserver", undefined);
  let height = 480;
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
    () => height,
  );
  await act(() =>
    root.render(<ChatMessage role="user" source="Read the report" />),
  );
  const clip = host.querySelector("[data-chat-user-text]")!;
  const toggle = host.querySelector<HTMLButtonElement>("[aria-controls]")!;
  expect(toggle.textContent).toBe("Show all");
  await act(() => toggle.click());
  expect(clip.classList.contains("max-h-60")).toBe(false);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  height = 22;
  await act(() => {
    window.dispatchEvent(new Event("resize"));
  });
  expect(host.querySelector("[aria-controls]")).toBeNull();
});

it("folds a custom source-backed body but keeps replacement editors and links reachable", async () => {
  let resize!: (height: number) => void;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(
        report: (entries: { contentRect: { height: number } }[]) => void,
      ) {
        resize = (height) => report([{ contentRect: { height } }]);
      }
      observe() {}
      disconnect() {}
    },
  );
  const source = "A long native request";
  const renderBody = (body: React.ReactNode) =>
    act(() =>
      root.render(
        <ChatMessage role="user" source={source}>
          {body}
        </ChatMessage>,
      ),
    );
  await renderBody(<span>{source}</span>);
  await act(() => resize(480));
  const clip = host.querySelector("[data-chat-user-text]")!;
  const toggle = () => host.querySelector<HTMLButtonElement>("[aria-controls]");
  expect(toggle()?.textContent).toBe("Show all");
  expect(clip.classList.contains("max-h-60")).toBe(true);
  await act(() => toggle()!.click());
  expect(toggle()?.textContent).toBe("Show less");
  await act(() => toggle()!.click());

  // Same source, new host content: editing and reference navigation cannot be clipped.
  await renderBody(
    <textarea aria-label="Edit message" defaultValue={source} />,
  );
  expect(toggle()).toBeNull();
  expect(clip.classList.contains("max-h-60")).toBe(false);
  await act(() => resize(480));
  expect(toggle()).toBeNull();
  await renderBody(<a href="/report">Read the report</a>);
  expect(clip.classList.contains("max-h-60")).toBe(false);
  await renderBody(<span>{source}</span>);
  await act(() => resize(480));
  expect(toggle()?.textContent).toBe("Show all");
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
  const sender = footer.querySelector("[data-chat-message-signature]")!;
  expect(sender.textContent).toBe("River");
  expect(sender.parentElement).toBe(
    footer.querySelector("[data-chat-message-identity]"),
  );
  expect(
    sender.parentElement?.compareDocumentPosition(
      footer.querySelector("[data-chat-copy]")!,
    ),
  ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(sender.parentElement?.querySelector("time")).toBeNull();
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

it("keeps resource actions outside the primary disclosure and retains preview focus behavior", async () => {
  const action = vi.fn();
  await act(() =>
    root.render(
      <ChatResource
        title="Release checklist"
        kind="Memo"
        collapsible
        actions={
          <button className={chatResourceStyles.action} onClick={action}>
            Copy link
          </button>
        }
      >
        <a href="#details">Details</a>
      </ChatResource>,
    ),
  );
  const primary = host.querySelector<HTMLButtonElement>(
    "button[aria-expanded]",
  )!;
  const secondary = [...host.querySelectorAll("button")].find(
    (button) => button.textContent === "Copy link",
  )!;
  expect(primary.contains(secondary)).toBe(false);
  secondary.focus();
  await act(() => secondary.click());
  expect(action).toHaveBeenCalledOnce();
  expect(primary.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(secondary);
  await act(() => primary.click());
  const detail = host.querySelector<HTMLAnchorElement>("a")!;
  detail.focus();
  await act(() =>
    detail.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  expect(primary.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(primary);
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

it("opens the opted-in resource below its row and restores its closed state without loading the preview", async () => {
  const preview = vi.fn(() => <p>18 passed</p>);
  function Preview() {
    return preview();
  }
  await act(() =>
    root.render(
      <ChatResource title="Report" collapsible>
        <Preview />
      </ChatResource>,
    ),
  );
  const row = host.querySelector("button")!;
  const detail = document.getElementById(row.getAttribute("aria-controls")!)!;
  expect(row.getAttribute("aria-expanded")).toBe("false");
  expect(detail.hidden).toBe(true);
  expect(preview).not.toHaveBeenCalled();
  row.focus();
  await act(() => row.click());
  expect(row.getAttribute("aria-expanded")).toBe("true");
  expect(detail.hidden).toBe(false);
  expect(detail.textContent).toBe("18 passed");
  await act(() => row.click());
  expect(document.activeElement).toBe(row);
  expect(detail.textContent).toBe("");
  expect(detail.hidden).toBe(true);

  const hostOpen = vi.fn();
  await act(() =>
    root.render(
      <ChatResource title="Report" onOpen={hostOpen} collapsible>
        Attached result
      </ChatResource>,
    ),
  );
  expect(host.querySelector("[aria-expanded]")).toBeNull();
  expect(host.textContent).toContain("Attached result");
  await act(() => host.querySelector("button")!.click());
  expect(hostOpen).toHaveBeenCalledOnce();
  await act(() =>
    root.render(
      <ChatResource title="Report" href="/reports/42" collapsible>
        Attached result
      </ChatResource>,
    ),
  );
  expect(host.querySelector("a")?.getAttribute("href")).toBe("/reports/42");
  expect(host.querySelector("button")).toBeNull();
  expect(host.textContent).toContain("Attached result");
});

it("closes a resource with Escape from its row or preview unless the host handles the key", async () => {
  let hostHandlesKey = false;
  const outerKey = vi.fn();
  await act(() =>
    root.render(
      <div onKeyDown={outerKey}>
        <ChatResource
          title="Report"
          collapsible
          onKeyDown={(event) => {
            if (hostHandlesKey) event.preventDefault();
          }}
        >
          <a href="#result">See result</a>
        </ChatResource>
      </div>,
    ),
  );
  const row = host.querySelector("button")!;
  const focus = vi.spyOn(row, "focus");
  const escape = (element: HTMLElement) =>
    act(() => {
      element.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      );
    });
  for (const origin of ["row", "preview"]) {
    await act(() => row.click());
    const element = origin === "row" ? row : host.querySelector("a")!;
    element.focus();
    await escape(element);
    expect(row.getAttribute("aria-expanded")).toBe("false");
    expect(host.querySelector("a")).toBeNull();
    expect(document.activeElement).toBe(row);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  }
  expect(outerKey).not.toHaveBeenCalled();
  hostHandlesKey = true;
  await act(() => row.click());
  const link = host.querySelector("a")!;
  link.focus();
  await escape(link);
  expect(row.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(link);
  expect(outerKey).toHaveBeenCalledOnce();
});

it("gives an attention item one named destination with its description", async () => {
  await act(() =>
    root.render(
      <ChatAttentionSummary
        groups={[
          {
            id: "tests",
            label: "Tests",
            items: [
              {
                id: "failed",
                title: "Integration report",
                detail: "Access needed",
                at: "Today",
                action: "reply",
                href: "/report",
              },
              {
                id: "pending",
                title: "Queued tests",
                href: "javascript:blocked",
              },
            ],
          },
        ]}
      />,
    ),
  );
  const links = host.querySelectorAll("a");
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute("aria-label")).toBe(
    "Reply to Integration report",
  );
  expect(links[0].getAttribute("href")).toBe("/report");
  expect(
    document.getElementById(links[0].getAttribute("aria-describedby")!)
      ?.textContent,
  ).toBe("Access needed · Today");
  expect(host.textContent).toContain("Queued tests");
});

it("keeps a host's portaled playback trigger in the assistant footer with a leading Copy action", async () => {
  function Playback() {
    const marker = useRef<HTMLSpanElement>(null);
    const [actions, setActions] = useState<HTMLElement | null>(null);
    useLayoutEffect(() => {
      setActions(
        marker.current?.closest<HTMLElement>(
          '[role="group"][aria-label="Message actions"]',
        ) ?? null,
      );
    }, []);
    return (
      <span ref={marker}>
        {actions && createPortal(<button>Read reply aloud</button>, actions)}
      </span>
    );
  }
  await act(() =>
    root.render(
      <ChatMessage
        role="assistant"
        sender="PR reviewer"
        source="18 passed."
        actions={<Playback />}
      />,
    ),
  );
  const actions = host.querySelector('[aria-label="Message actions"]')!;
  expect(actions.querySelector("button")?.textContent).toBe("Read reply aloud");
  const sender = host.querySelector("[data-chat-message-signature]")!;
  expect(sender.parentElement?.compareDocumentPosition(actions)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(
    actions.nextElementSibling?.querySelector("[data-chat-copy]"),
  ).not.toBeNull();
});

it.each(["user", "assistant"] as const)(
  "places %s avatar and name before actions with Copy last",
  async (role) => {
    const fork = vi.fn();
    const copy = vi.fn();
    await act(() =>
      root.render(
        <ChatMessage
          role={role}
          source="Reply text"
          sender="Tom"
          avatar={<span data-test-avatar="" />}
          onFork={fork}
          onCopyText={copy}
        />,
      ),
    );
    const footer = host.querySelector("[data-chat-message-footer]")!;
    const identity = footer.querySelector("[data-chat-message-identity]")!;
    expect(identity.hasAttribute("data-chat-message-identity")).toBe(true);
    expect(identity.firstElementChild!.hasAttribute("data-chat-avatar")).toBe(
      true,
    );
    expect(identity.lastElementChild!.textContent).toBe("Tom");
    const buttons = [...footer.querySelectorAll<HTMLButtonElement>("button")];
    expect(buttons.at(-1)!.hasAttribute("data-chat-copy")).toBe(true);
    const forkButton = footer.querySelector<HTMLButtonElement>(
      '[aria-label="Fork from here"]',
    )!;
    expect(forkButton.querySelector(".lucide-git-branch-plus")).not.toBeNull();
    await act(() => forkButton.click());
    expect(fork).toHaveBeenCalledTimes(1);
    await act(() => buttons.at(-1)!.click());
    expect(copy).toHaveBeenCalledWith("Reply text");
  },
);

it.each(["user", "assistant"] as const)(
  "keeps %s identity and actions together with a centered timestamp on its own line",
  async (role) => {
    await act(() =>
      root.render(
        <ChatMessage
          role={role}
          sender="Tom"
          status="Not confirmed"
          source="Hello"
          avatar={<span />}
          timestamp="10:30"
          dateTime="2026-12-20T10:30:00Z"
          onFork={() => {}}
        />,
      ),
    );
    const footer = host.querySelector("[data-chat-message-footer]")!;
    const identity = footer.querySelector("[data-chat-message-identity]")!;
    const fork = footer.querySelector('[aria-label="Fork from here"]')!;
    const timestamp = footer.querySelector("time")!;
    expect(identity.className).not.toContain("mr-auto");
    expect(identity.nextElementSibling).toBe(fork);
    expect(footer.lastElementChild).toBe(timestamp);
    expect(timestamp.previousElementSibling?.textContent).toBe("Not confirmed");
    expect(timestamp.previousElementSibling?.contains(identity)).toBe(false);
    expect(fork).not.toBeNull();
    expect(timestamp.className).toContain("order-last");
    expect(timestamp.className).toContain("basis-full");
    expect(timestamp.className).toContain("text-center");
    expect(timestamp.dateTime).toBe("2026-12-20T10:30:00Z");
    expect(identity.querySelector("time")).toBeNull();
  },
);

it("discloses secondary controls without remounting their state and returns keyboard focus on Escape", async () => {
  const mounted = vi.fn();
  const disposed = vi.fn();
  function HostAction() {
    const [count, setCount] = useState(0);
    useEffect(() => {
      mounted();
      return disposed;
    }, []);
    return <button onClick={() => setCount(count + 1)}>Task {count}</button>;
  }
  await act(() =>
    root.render(
      <ChatMessage
        role="assistant"
        sender="Ge · Embr"
        source="Ready"
        onFork={() => {}}
        timestamp="10:30"
        actions={<HostAction />}
      />,
    ),
  );
  const more = host.querySelector<HTMLButtonElement>(
    '[aria-label="More message actions"]',
  )!;
  const group = document.getElementById(more.getAttribute("aria-controls")!)!;
  const task = group.querySelector<HTMLButtonElement>("button")!;
  expect(more.getAttribute("aria-expanded")).toBe("false");
  expect(group.getAttribute("data-expanded")).toBeNull();
  await act(() => more.click());
  expect(more.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(task);
  await act(() => task.click());
  await act(() =>
    task.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  expect(document.activeElement).toBe(more);
  expect(more.getAttribute("aria-expanded")).toBe("false");
  await act(() => more.click());
  expect(group.querySelector("button")).toBe(task);
  expect(task.textContent).toBe("Task 1");
  expect(mounted).toHaveBeenCalledTimes(1);
  expect(disposed).not.toHaveBeenCalled();
  expect(
    host.querySelector("time")?.parentElement?.lastElementChild?.tagName,
  ).toBe("TIME");
});

it("collapses pointer-opened secondary actions on Escape without closing the enclosing panel", async () => {
  const panelEscape = vi.fn();
  await act(() =>
    root.render(
      <div
        onKeyDown={(event) => {
          if (event.key === "Escape") panelEscape();
        }}
      >
        <ChatMessage
          role="assistant"
          sender="Embr"
          source="Ready"
          actions={<button>Read aloud</button>}
        />
      </div>,
    ),
  );
  const more = host.querySelector<HTMLButtonElement>(
    '[aria-label="More message actions"]',
  )!;
  // A pointer click (detail 1) keeps focus on the trigger.
  more.focus();
  await act(() =>
    more.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })),
  );
  expect(more.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(more);
  const escape = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
  });
  await act(() => more.dispatchEvent(escape));
  expect(more.getAttribute("aria-expanded")).toBe("false");
  expect(escape.defaultPrevented).toBe(true);
  expect(panelEscape).not.toHaveBeenCalled();
  // Collapsed, Escape belongs to the enclosing panel again.
  await act(() =>
    more.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  expect(panelEscape).toHaveBeenCalledOnce();
});

it.each([
  { role: "user" as const, align: "end" as const, expected: "justify-end" },
  { role: "user" as const, align: "start" as const, expected: "justify-start" },
  {
    role: "assistant" as const,
    align: "start" as const,
    expected: "justify-start",
  },
])(
  "keeps expanded secondary actions on their signature side: $role $align",
  async ({ role, align, expected }) => {
    await act(() =>
      root.render(
        <ChatMessage
          role={role}
          avatar={align === "start" ? <span>Avatar</span> : undefined}
          sender="Person"
          source="Message"
          actions={<button>Send directly</button>}
        />,
      ),
    );
    const more = host.querySelector<HTMLButtonElement>(
      '[aria-label="More message actions"]',
    )!;
    await act(() => more.click());
    const secondary = host.querySelector<HTMLElement>(
      "[data-chat-secondary-actions]",
    )!;
    expect(secondary.className).toContain("[justify-content:inherit]");
    expect(secondary.parentElement?.className).toContain(
      "[justify-content:inherit]",
    );
    expect(
      secondary.closest("[data-chat-message-footer]")?.className,
    ).toContain(expected);
    expect(secondary.getAttribute("data-expanded")).toBe("true");
  },
);
