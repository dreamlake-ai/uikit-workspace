// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ActivityTimeline } from "./ActivityTimeline";
import type { ChatActivityItem } from "./types";

const first: ChatActivityItem = {
  id: "build",
  kind: "tool",
  label: "Read build",
  detail: "Checking the build status.",
  status: "running",
};
const second: ChatActivityItem = {
  id: "tests",
  kind: "tool",
  label: "Read tests",
  detail: "Waiting for the test report.",
  status: "running",
};
let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});
const render = (items: ChatActivityItem[], open = false) =>
  act(() =>
    root.render(
      <>
        <ActivityTimeline items={items} defaultOpen={open} />
        <button>Next answer</button>
      </>,
    ),
  );

it("folds only a previously running call and reveals the new answer and failure immediately", async () => {
  let finish!: () => void;
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const getAnimations = vi.fn(() => [
    { animationName: "uikit-chat-complete", finished },
  ]);
  const prototype = HTMLElement.prototype;
  const original = Object.getOwnPropertyDescriptor(prototype, "getAnimations");
  Object.defineProperty(prototype, "getAnimations", {
    configurable: true,
    value: getAnimations,
  });
  try {
    const pending: ChatActivityItem = {
      id: "approve",
      kind: "approval",
      label: "Approve review",
      status: "pending",
    };
    const archived = {
      ...first,
      id: "archive",
      label: "Past result",
      status: "complete" as const,
    };
    await render([first, second, pending, archived]);
    await render([
      { ...first, progress: "2 of 3 checked" },
      second,
      pending,
      archived,
    ]);
    expect(getAnimations).not.toHaveBeenCalled();
    const failureOrigin = host.querySelector(
      '[aria-label="Read tests, Running"]',
    );
    await render([
      { ...first, status: "complete", detail: "Hidden private fixture" },
      { ...second, status: "failed" },
      pending,
      archived,
    ]);
    const settling = host.querySelector('[data-chat-folded-row="completing"]')!;
    expect(settling).not.toBeNull();
    expect(settling.hasAttribute("inert")).toBe(true);
    expect(settling.getAttribute("aria-hidden")).toBe("true");
    expect(settling.textContent).toContain("Complete");
    expect(settling.querySelector("button")).toBeNull();
    expect(host.textContent).not.toContain("Hidden private fixture");
    expect(host.textContent).not.toContain("Past result");
    expect(host.querySelector('[aria-label="Read tests, Failed"]')).toBe(
      failureOrigin,
    );
    expect(host.textContent).toContain("Approve reviewPending");
    expect(
      host.querySelector('[aria-label="Approve review, Pending"]'),
    ).toBeNull();
    expect(host.querySelector('[role="status"]')?.textContent).toContain(
      "0 running. 2 need attention.",
    );
    await act(async () => {
      finish();
      await finished;
    });
    expect(
      host.querySelector('[data-chat-folded-row="completing"]'),
    ).toBeNull();
  } finally {
    if (original) Object.defineProperty(prototype, "getAnimations", original);
    else Reflect.deleteProperty(prototype, "getAnimations");
  }
});

it("retains the inspected receipt through completion and same-row collapse until the reader leaves the row", async () => {
  await render([first, second]);
  const origin = host.querySelector<HTMLButtonElement>(
    '[aria-label="Read build, Running"]',
  )!;
  await act(() => {
    origin.focus();
    origin.click();
  });
  expect(origin.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(origin);
  await render([
    { ...first, status: "complete", detail: "Build succeeded." },
    second,
  ]);
  expect(document.activeElement).toBe(origin);
  expect(host.querySelector("[data-chat-detail]")?.textContent).toContain(
    "Build succeeded.",
  );
  await act(() => origin.click());
  await vi.waitFor(() => expect(document.activeElement).toBe(origin));
  expect(origin.getAttribute("aria-label")).toBe("Read build, Complete");
  await act(() => {
    (host.lastElementChild as HTMLButtonElement).focus();
  });
  expect(origin.isConnected).toBe(false);
});

it("keeps manually expanded work open and skips completion motion for a saved turn", async () => {
  await render([first, second], true);
  const origin = host.querySelector('[aria-label="Read build, Running"]');
  await render([{ ...first, status: "complete" }, second], true);
  expect(host.querySelector('[aria-label="Read build, Complete"]')).toBe(
    origin,
  );
  expect(host.querySelector('[data-chat-folded-row="completing"]')).toBeNull();
  await act(() =>
    root.render(
      <ActivityTimeline
        key="archive"
        items={[{ ...first, status: "complete" }]}
      />,
    ),
  );
  expect(host.textContent).not.toContain(first.label);
});

it("groups only explicit caller links and mounts the selected tool result in its own row", async () => {
  const items: ChatActivityItem[] = [
    { id: "lead", kind: "agent", label: "Reviewer", status: "running" },
    {
      id: "orphan",
      parentId: "missing",
      kind: "tool",
      label: "Unassigned",
      status: "running",
    },
    {
      id: "test",
      parentId: "worker",
      kind: "tool",
      label: "Read tests",
      status: "failed",
      detail: "Report missing.",
    },
    {
      id: "worker",
      parentId: "lead",
      kind: "agent",
      label: "Test reader",
      status: "running",
    },
    {
      id: "a",
      parentId: "b",
      kind: "agent",
      label: "Cycle A",
      status: "running",
    },
    {
      id: "b",
      parentId: "a",
      kind: "agent",
      label: "Cycle B",
      status: "running",
    },
  ];
  await render(items, true);
  const list = host.querySelector('[aria-label="Turn activity"]')!;
  const rows = Array.from(list.querySelectorAll("li"));
  expect(rows.map((row) => row.getAttribute("aria-level"))).toEqual([
    "1",
    "2",
    "3",
    "1",
    "1",
    "1",
  ]);
  [
    "Reviewer",
    "Test reader",
    "Read tests",
    "Unassigned",
    "Cycle A",
    "Cycle B",
  ].forEach((name, index) => {
    expect(rows[index].textContent).toContain(name);
    expect(rows[index].querySelector("button") !== null).toBe(index === 2);
  });
  const trigger = rows[2].querySelector("button")!;
  await act(() => trigger.click());
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(
    document.getElementById(trigger.getAttribute("aria-controls")!)
      ?.textContent,
  ).toContain("Report missing.");
  expect(rows[2].querySelector("[data-chat-detail]")).not.toBeNull();
  expect(list.querySelectorAll("li")).toHaveLength(items.length);
  expect(list.querySelectorAll("button")).toHaveLength(1);
  expect(host.querySelector('[aria-label="Back to activity"]')).toBeNull();
  await act(() => trigger.click());
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(host.textContent).not.toContain("Report missing.");
});

it.each([
  { height: 58, expectedOffset: 162 },
  { height: 1300, expectedOffset: 152 },
])(
  "reveals a $height-pixel result inside its transcript and restores the exact origin",
  async ({ height, expectedOffset }) => {
    const oldRect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.hasAttribute("data-chat-viewport"))
          return new DOMRect(0, 100, 320, 200);
        if (this.matches('button[aria-label="Read tests, Failed"]'))
          return new DOMRect(0, 276, 310, 26);
        if (this.id && this.querySelector("[data-chat-detail]"))
          return new DOMRect(12, 302, 298, height);
        return oldRect.call(this);
      },
    );
    await act(() =>
      root.render(
        <div data-chat-viewport="" style={{ overflowY: "auto" }}>
          <ActivityTimeline
            items={[
              {
                id: "call",
                kind: "tool",
                label: "Read tests",
                status: "failed",
                detail: "Try again.",
              },
            ]}
          />
        </div>,
      ),
    );
    const viewport = host.querySelector<HTMLElement>("[data-chat-viewport]")!;
    Object.defineProperties(viewport, {
      scrollHeight: { value: 1200 },
      clientHeight: { value: 200 },
    });
    viewport.scrollTop = 100;
    const row = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Read tests, Failed"]',
    )!;
    await act(() => row.click());
    expect(viewport.scrollTop).toBe(expectedOffset);
    expect(document.activeElement).toBe(row);
    await act(() =>
      row.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      ),
    );
    expect(viewport.scrollTop).toBe(100);
    expect(document.activeElement).toBe(row);
  },
);

it("keeps one brief mounted as calls settle and nests explicit subprocesses", async () => {
  const show = (status: ChatActivityItem["status"]) =>
    act(() =>
      root.render(
        <ActivityTimeline
          brief="Review builds"
          items={[
            { ...first, status },
            { ...second, parentId: first.id },
          ]}
        />,
      ),
    );
  await show("running");
  const toggle = host.querySelector("button")!;
  expect(toggle.textContent).toContain("Review builds");
  expect(host.querySelectorAll("button")).toHaveLength(1);
  await show("failed");
  expect(host.querySelector("button")).toBe(toggle);
  expect(host.querySelectorAll("button")).toHaveLength(1);
  await act(() => toggle.click());
  expect(host.querySelector('[aria-level="2"]')?.textContent).toContain(
    "Read tests",
  );
  await show("complete");
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
});
