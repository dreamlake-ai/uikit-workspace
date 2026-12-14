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

it("exposes nine components for conversation records and input", () => {
  expect(Object.keys(chat).sort()).toEqual([
    "ChatApproval",
    "ChatBubble",
    "ChatComposer",
    "ChatPanel",
    "ChatPrompts",
    "ChatQuestions",
    "ChatReply",
    "ChatThink",
    "ChatThoughtChain",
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
    act(() => root.render(<chat.ChatThoughtChain items={rows} defaultOpen />));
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
