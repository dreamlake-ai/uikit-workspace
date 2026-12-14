// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { AgentChatTurn } from "./legacy";

it("keeps produced files and the answer outside an opened tool receipt", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () =>
      root.render(
        <AgentChatTurn
          request={{ source: "Read the report" }}
          activity={{
            items: [
              {
                id: "report",
                kind: "tool",
                label: "Read report",
                status: "failed",
                detail: "Report expired",
              },
            ],
          }}
          results={<a href="/unit">Unit tests</a>}
          answer={{ source: "18 tests passed." }}
        />,
      ),
    );
    const turn = host.querySelector("[data-chat-turn]")!;
    const row = turn.querySelector<HTMLButtonElement>(
      '[aria-label="Read report, Failed"]',
    )!;
    await act(async () => row.click());
    expect(turn.querySelector("[data-chat-detail]")?.textContent).toContain(
      "Report expired",
    );
    const output = turn.querySelector("[data-agent-output]")!;
    expect(output.querySelector("[data-chat-detail]")).toBeNull();
    expect(output.querySelector("[data-agent-output-files]")?.textContent).toBe(
      "Unit tests",
    );
    const content = turn.textContent!;
    expect(content.indexOf("Read the report")).toBeLessThan(
      content.indexOf("Read report"),
    );
    expect(content.indexOf("Unit tests")).toBeLessThan(
      content.indexOf("18 tests passed."),
    );
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});

it("keeps host-owned content in the same turn without message wrappers", () => {
  const html = renderToStaticMarkup(
    <AgentChatTurn
      request={<p>Question</p>}
      activity={<p>Shared summary</p>}
    />,
  );
  expect(html).toContain("<p>Question</p><p>Shared summary</p>");
  expect(html).not.toContain("data-agent-output");
});
