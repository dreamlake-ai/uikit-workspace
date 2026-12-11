// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ChatQuote } from "./ChatQuote";

it("retains valid single lines and ranges and omits unavailable positions", () => {
  const text = (lines?: readonly [number, number]) => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(
      <ChatQuote title="Handoff" lines={lines} />,
    );
    return host.textContent;
  };
  expect(text([8, 8])).toBe("HandoffL8");
  expect(text([8, 11])).toBe("HandoffL8–11");
  for (const range of [undefined, [0, 3], [8, 7], [2, Infinity]] as const)
    expect(text(range)).toBe("Handoff");
});

it("keeps focus in the draft on pointer activation and makes saved quotes inert", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const onOpen = vi.fn(),
    onRemove = vi.fn();
  const render = (readOnly: boolean) =>
    act(() =>
      root.render(
        <>
          <input defaultValue="Keep this draft" />
          <ChatQuote
            title="Handoff"
            lines={[4, 6]}
            readOnly={readOnly}
            onOpen={onOpen}
            onRemove={onRemove}
          />
        </>,
      ),
    );
  try {
    await render(false);
    const draft = host.querySelector("input")!;
    draft.focus();
    const [open, remove] = host.querySelectorAll("button");
    expect(open.getAttribute("aria-label")).toContain("Handoff, L4–6");
    expect(remove.getAttribute("aria-label")).toBe("Remove quote");
    for (const button of [open, remove]) {
      const event = new MouseEvent("mousedown", {
        bubbles: true,
        cancelable: true,
      });
      button.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      button.click();
      expect(document.activeElement).toBe(draft);
    }
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledTimes(1);
    await render(true);
    expect(host.querySelectorAll("button")).toHaveLength(0);
    expect(host.querySelector("[data-chat-quote]")?.textContent).toBe(
      "HandoffL4–6",
    );
    expect(draft.value).toBe("Keep this draft");
  } finally {
    await act(() => root.unmount());
    host.remove();
  }
});
