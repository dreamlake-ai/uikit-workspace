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
  status: "running",
};
const second: ChatActivityItem = {
  id: "tests",
  kind: "tool",
  label: "Read tests",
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
    expect(
      host.querySelector('[aria-label="Approve review, Pending"]'),
    ).not.toBeNull();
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

it("retains the inspected receipt through completion and Back until the reader leaves the row", async () => {
  await render([first, second]);
  const origin = host.querySelector<HTMLButtonElement>(
    '[aria-label="Read build, Running"]',
  )!;
  await act(() => {
    origin.focus();
    origin.click();
  });
  const back = host.querySelector<HTMLButtonElement>("[data-chat-back]")!;
  await render([
    { ...first, status: "complete", detail: "Build succeeded." },
    second,
  ]);
  expect(document.activeElement).toBe(back);
  expect(host.querySelector("[data-chat-detail]")?.textContent).toContain(
    "Build succeeded.",
  );
  await act(() => back.click());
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
