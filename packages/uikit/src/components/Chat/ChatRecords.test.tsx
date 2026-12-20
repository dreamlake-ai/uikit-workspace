// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as chat from "../../chat";

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});

it("exposes the public chat components and resource style helper", () => {
  expect(Object.keys(chat).sort()).toEqual([
    "ChatActivity",
    "ChatApproval",
    "ChatBubble",
    "ChatComposer",
    "ChatPanel",
    "ChatPrompts",
    "ChatQuestions",
    "ChatReply",
    "ChatResource",
    "ChatThink",
    "ChatToolCalls",
    "chatResourceStyles",
  ]);
});

it("copies the visible blocks in order and keeps saved actions and directives inert", async () => {
  const copy = vi.fn();
  const activate = vi.fn();
  await act(() =>
    root.render(
      <chat.ChatReply
        readOnly
        onCopyText={copy}
        renderDirective={activate}
        onReply={activate}
        actions={<button onClick={activate}>Live action</button>}
        blocks={[
          {
            id: "a",
            kind: "markdown",
            text: "Review :memo[report].\nNext line.",
          },
          {
            id: "b",
            kind: "result",
            title: "Receipt",
            text: "18 tests passed.",
            source: "18 / 18",
          },
          {
            id: "c",
            kind: "resource",
            title: "Review memo",
            href: "javascript:alert(1)",
          },
        ]}
      />,
    ),
  );
  expect(host.querySelector("br")).not.toBeNull();
  expect(host.textContent).not.toContain("Live action");
  expect(host.querySelector("a")).toBeNull();
  await act(() =>
    host.querySelector<HTMLButtonElement>("[data-chat-copy]")!.click(),
  );
  expect(copy).toHaveBeenCalledWith(
    "Review :memo[report].\nNext line.\n\n18 tests passed.\n\nReview memo",
  );
  expect(activate).not.toHaveBeenCalled();
});

it("keeps separately opened tool details visible across an update", async () => {
  const items: chat.ChatActivityItem[] = ["Unit", "Integration"].map(
    (label) => ({
      kind: "tool",
      id: label,
      label,
      status: "running",
      detail: label + " report",
    }),
  );
  const render = (rows: chat.ChatActivityItem[]) =>
    act(() => root.render(<chat.ChatActivity items={rows} defaultOpen />));
  await render(items);
  for (const item of items)
    await act(() =>
      host
        .querySelector<HTMLButtonElement>(
          '[aria-label="' + item.label + ', Running"]',
        )!
        .click(),
    );
  await render([{ ...items[0], status: "complete" }, items[1]]);
  expect(
    host.querySelectorAll('[role="region"][aria-label="Selected activity"]'),
  ).toHaveLength(2);
});

it("renders authored Markdown, local Memo badges, file previews and delivery actions with exact Copy", async () => {
  const source =
    "Read **PR #42** in :memo[checklist].\n\n- Keep `:memo[literal]` as code";
  const copy = vi.fn(),
    retry = vi.fn();
  await act(() =>
    root.render(
      <chat.ChatBubble
        format="markdown"
        source={source}
        status="Failed"
        actions={<button onClick={retry}>Retry</button>}
        onCopyText={copy}
        attachments={
          <chat.ChatBubble.Attachment label="results.csv">
            18 passed
          </chat.ChatBubble.Attachment>
        }
      />,
    ),
  );
  expect(host.querySelector("strong")?.textContent).toBe("PR #42");
  expect(host.querySelectorAll('[data-chat-directive="note"]')).toHaveLength(1);
  expect(host.querySelector("li code")?.textContent).toBe(":memo[literal]");
  expect(host.querySelector("a")).toBeNull();
  expect(host.textContent).toContain("Failed");
  await act(() =>
    host
      .querySelector<HTMLButtonElement>(
        "[data-chat-message-attachments] button",
      )!
      .click(),
  );
  expect(host.textContent).toContain("18 passed");
  await act(() =>
    host
      .querySelector<HTMLButtonElement>(
        '[aria-label="Message actions"] button',
      )!
      .click(),
  );
  expect(retry).toHaveBeenCalledOnce();
  await act(() =>
    host.querySelector<HTMLButtonElement>("[data-chat-copy]")!.click(),
  );
  expect(copy).toHaveBeenCalledWith(source);
});

it("links only exact authorized references while preserving raw copy and inert history by default", async () => {
  const source = "See :memo[release] and :artifact[trace].";
  const references = {
    ":memo[release]": { title: "Release checklist", href: "/release" },
    ":artifact[trace]": { title: "Untrusted", href: "javascript:alert(1)" },
  };
  const copy = vi.fn();
  await act(() =>
    root.render(
      <chat.ChatReply
        blocks={[{ id: "1", kind: "markdown", text: source }]}
        references={references}
        onCopyText={copy}
      />,
    ),
  );
  const links = host.querySelectorAll("a");
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute("href")).toBe("/release");
  expect(links[0].target).toBe("_blank");
  expect(links[0].querySelector("svg")).toBeTruthy();
  await act(() =>
    host
      .querySelector<HTMLButtonElement>('[aria-label="Copy message"]')!
      .click(),
  );
  expect(copy).toHaveBeenCalledWith(source);
  await act(() =>
    root.render(<chat.ChatBubble format="markdown" source={source} readOnly />),
  );
  expect(host.querySelector("a")).toBeNull();
});
it("keeps the provider summary behind one Thinking disclosure", async () => {
  await act(() =>
    root.render(
      <chat.ChatThink
        record={{ text: "I compared build IDs.", status: "complete" }}
      />,
    ),
  );
  const toggle = host.querySelector("button")!;
  expect(toggle.textContent).toBe("Thinking");
  expect(host.textContent).not.toContain("compared");
  await act(() => toggle.click());
  expect(host.textContent).toContain("compared");
});
it("disables permission changes inside custom toolbars during a run", async () => {
  await act(() =>
    root.render(
      <chat.ChatComposer
        status="streaming"
        value=""
        onValueChange={() => {}}
        toolbar={
          <chat.ChatComposer.Toolbar>
            <chat.ChatComposer.Permissions
              value="read-only"
              onChange={() => {}}
            />
          </chat.ChatComposer.Toolbar>
        }
      />,
    ),
  );
  expect(
    host.querySelector<HTMLButtonElement>(
      '[aria-label="Permissions: Read only"]',
    )!.disabled,
  ).toBe(true);
});

it("shows a tool-only transcript without a summary, parent activity or invented result", async () => {
  const calls: chat.ChatToolCall[] = [
    { id: "a", label: "Read checklist", status: "running", progress: "2 of 3" },
  ];
  await act(() => root.render(<chat.ChatToolCalls calls={[]} />));
  expect(host.innerHTML).toBe("");
  await act(() => root.render(<chat.ChatToolCalls calls={calls} />));
  const trigger = host.querySelector("button")!;
  expect(trigger.textContent).toBe("1 tool call · working…");
  expect(
    host.querySelector("[data-chat-activity], [data-reasoning-preview]"),
  ).toBeNull();
  await act(() => trigger.click());
  expect(host.textContent).toContain("2 of 3");
  expect(host.querySelector("li button")).toBeNull();
  await act(() =>
    root.render(
      <chat.ChatToolCalls
        expanded
        calls={[
          {
            ...calls[0],
            status: "failed",
            detail: "Expired report",
            latencyMs: -1,
          },
        ]}
      />,
    ),
  );
  expect(host.querySelectorAll("button")).toHaveLength(1);
  await act(() => host.querySelector<HTMLButtonElement>("li button")!.click());
  expect(host.textContent).toContain("Expired report");
  expect(host.textContent).not.toMatch(/Input|Result|-1 ms/);
});

it("keys independent receipt disclosures by attempt and renders authorized text literally", async () => {
  const first: chat.ChatToolCall = {
    id: "a",
    label: "Read trace",
    status: "failed",
    input: "<img src=x>",
    result: "expired",
    latencyMs: 0,
  };
  const retry: chat.ChatToolCall = {
    id: "b",
    label: "Read trace",
    status: "running",
    name: "read_log",
  };
  const render = (calls: chat.ChatToolCall[]) =>
    act(() => root.render(<chat.ChatToolCalls calls={calls} defaultOpen />));
  await render([first, retry]);
  expect(host.querySelector("pre")).toBeNull();
  const buttons = () => host.querySelectorAll<HTMLButtonElement>("li button");
  await act(() => buttons()[0].click());
  await render([{ ...retry, status: "complete", result: "ok" }, first]);
  expect(buttons()[0].getAttribute("aria-expanded")).toBe("false");
  expect(buttons()[1].getAttribute("aria-expanded")).toBe("true");
  expect(host.textContent).toContain("0 ms");
  expect(host.querySelector("img")).toBeNull();
  expect(host.querySelector("pre")?.textContent).toBe("<img src=x>");
  await act(() => buttons()[0].click());
  expect(
    [...host.querySelectorAll('pre[aria-label="Result"]')].map(
      (n) => n.textContent,
    ),
  ).toEqual(["ok", "expired"]);
});

it("groups mixed work under one heading with one released summary", async () => {
  await act(() =>
    root.render(
      <chat.ChatActivity
        defaultOpen
        items={[
          { id: "s", kind: "summary", label: "Thinking", status: "complete" },
          {
            id: "t",
            kind: "tool",
            label: "Read report",
            status: "complete",
            detail: "Passed",
          },
        ]}
        renderDetail={(item) =>
          item.kind === "tool" ? <p>18 checks passed.</p> : null
        }
        renderSummary={() => (
          <chat.ChatThink
            expanded
            record={{ text: "Compared runs.", status: "complete" }}
          />
        )}
      />,
    ),
  );
  const work = host.querySelector('[aria-label="Work details"]')!;
  expect(work.textContent?.match(/Thinking/g)).toHaveLength(1);
  expect(work.querySelectorAll("button")).toHaveLength(1);
  expect(work.textContent).toContain("Compared runs.");
  await act(() => work.querySelector("button")!.click());
  expect(work.textContent).toContain("18 checks passed.");
});

it("routes only validated links, preserving native navigation on modified clicks", async () => {
  const open = vi.fn();
  const resolve = vi.fn<chat.ChatLinkResolver>(({ kind }) =>
    kind === "markdown" ? "_blank" : open,
  );
  await act(() =>
    root.render(
      <chat.ChatPanel resolveLink={resolve}>
        <chat.ChatBubble
          source="Read :memo[release] and :memo[unknown]"
          format="markdown"
          references={{
            ":memo[release]": { title: "Release", href: "/release" },
            ":memo[unknown]": { title: "Unknown", href: "javascript:alert(1)" },
          }}
        />
        <chat.ChatReply
          blocks={[
            { id: "a", kind: "markdown", text: "[Review](/review)" },
            { id: "b", kind: "resource", title: "Report", href: "/report" },
          ]}
        />
      </chat.ChatPanel>,
    ),
  );
  const links = host.querySelectorAll("a");
  expect(links).toHaveLength(3);
  expect(resolve).not.toHaveBeenCalledWith(
    expect.objectContaining({ href: expect.stringContaining("javascript:") }),
  );
  expect(links[1].target).toBe("_blank");
  expect(links[1].rel).toContain("noopener");
  for (const link of [links[0], links[2]]) {
    expect(link.target).toBe("");
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  }
  expect(open).toHaveBeenCalledTimes(2);
  const native = vi.fn();
  document.addEventListener(
    "click",
    (e) => {
      native(e.defaultPrevented);
      e.preventDefault();
    },
    { once: true },
  );
  links[0].dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }),
  );
  expect(native).toHaveBeenCalledWith(false);
  expect(open).toHaveBeenCalledTimes(2);
});
it("keeps literal lines and avoids empty paragraphs at summary boundaries", async () => {
  await act(() =>
    root.render(
      <chat.ChatThink
        expanded
        record={{
          text: "\n  First\nline.\n\n \nSecond.\n\n",
          status: "streaming",
        }}
      />,
    ),
  );
  const detail = host.querySelector('[aria-label="Provider summary"]')!;
  expect(Array.from(detail.children, (child) => child.textContent)).toEqual([
    "First\nline.",
    "\n\n \n",
    "Second.",
  ]);
});
