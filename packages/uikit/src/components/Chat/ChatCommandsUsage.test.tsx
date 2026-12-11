// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ChatCommandList } from "./ChatCommandList";
import { ChatUsage } from "./ChatUsage";

it("keeps command focus in the host input, identifies the active option and passes alternate picks to the host", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const element = document.createElement("div");
  document.body.append(element);
  const root = createRoot(element);
  const pick = vi.fn();
  try {
    await act(() =>
      root.render(
        <>
          <input
            role="combobox"
            aria-controls="commands"
            aria-expanded
            aria-activedescendant="commands-0"
          />
          <ChatCommandList
            id="commands"
            label="Commands"
            rows={[{ key: "tests", label: "Find tests" }]}
            selected={0}
            match="tes"
            onPick={pick}
          />
        </>,
      ),
    );
    const input = element.querySelector("input")!;
    const option = element.querySelector<HTMLElement>("#commands-0")!;
    input.focus();
    expect(option.getAttribute("aria-selected")).toBe("true");
    expect(option.querySelector("mark")?.textContent).toBe("tes");
    expect(
      option.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      ),
    ).toBe(false);
    option.dispatchEvent(
      new MouseEvent("click", { bubbles: true, ctrlKey: true }),
    );
    expect(pick).toHaveBeenCalledWith(0, true);
    expect(document.activeElement).toBe(input);
  } finally {
    await act(() => root.unmount());
    element.remove();
    vi.unstubAllGlobals();
  }
});

it("reveals the usage details inside the panel only on request", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const element = document.createElement("section");
  const root = createRoot(element);
  try {
    await act(() =>
      root.render(
        <ChatUsage summary="2 calls">One call reported usage.</ChatUsage>,
      ),
    );
    const button = element.querySelector("button")!;
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(element.textContent).not.toContain("reported");
    await act(() => button.click());
    expect(element.textContent).toContain("One call reported usage.");
    expect(button.getAttribute("aria-expanded")).toBe("true");
  } finally {
    await act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
