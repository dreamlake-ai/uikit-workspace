// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  AgentChatToolbar,
  agentChatToolbarButtonClass,
} from "./AgentChatToolbar";

it("keeps the quote, namespace, run status and capabilities in the composer's own layout", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <AgentChatToolbar
      beforeNamespace={<span>Quoted release note</span>}
      namespace="release"
      status={<span role="status">Stopping…</span>}
      controlsId="conversation-tools"
    >
      <button>Permission level</button>
    </AgentChatToolbar>,
  );
  expect(Array.from(host.children, (node) => node.textContent)).toEqual([
    "Quoted release note",
    "Resources · release",
    "Stopping…",
    "Permission level",
  ]);
  const namespace = host.querySelector(
    '[aria-label="Agent namespace: release"]',
  );
  expect(namespace?.getAttribute("role")).toBe("status");
  expect(namespace?.getAttribute("title")).toContain("/su <namespace>");
  const controls = host.querySelector<HTMLElement>("#conversation-tools");
  expect(
    controls?.matches(
      '[role="group"][aria-label="Agent capabilities"][data-agent-toolbar]',
    ),
  ).toBe(true);
  expect(controls?.classList.contains("gap-[6px]")).toBe(true);
  expect(controls?.hidden).toBe(false);
});

it("hides only the controls and leaves a supplied status visible without a namespace", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <AgentChatToolbar
      hideControls
      status={<span role="status">Checking namespace…</span>}
    >
      <button>Permission level</button>
    </AgentChatToolbar>,
  );
  expect(host.children).toHaveLength(2);
  expect(host.querySelector('[aria-label^="Agent namespace"]')).toBeNull();
  expect(host.querySelector<HTMLElement>('[role="status"]')?.hidden).toBe(
    false,
  );
  expect(host.querySelector<HTMLElement>("[data-agent-toolbar]")?.hidden).toBe(
    true,
  );
});

it("keeps the native button size and focus ring for both toggle states", () => {
  for (const active of [false, true]) {
    const style = agentChatToolbarButtonClass(active).split(" ");
    expect(style).toEqual(
      expect.arrayContaining([
        "h-[20px]",
        "w-[24px]",
        "focus-visible:outline-2",
      ]),
    );
    expect(style).toContain(active ? "text-uikit-ink" : "text-uikit-muted");
    expect(style).toContain(active ? "opacity-100" : "opacity-70");
  }
});
