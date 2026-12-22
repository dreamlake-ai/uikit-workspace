// @vitest-environment jsdom
import { act, useState, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ChatComposer } from "./ChatComposer";

const resources = {
  scopeKey: "review",
  options: [
    { id: "pr", kind: "memo", label: "PR checklist", insertText: ":memo[pr]" },
    { id: "ci", kind: "memo", label: "Test results", insertText: ":memo[ci]" },
    {
      id: "reviewer",
      kind: "context",
      label: "PR reviewer",
      insertText: "@reviewer",
    },
  ],
};
let host: HTMLDivElement;
let root: Root;
const send = vi.fn();
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  send.mockClear();
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});
function Draft({
  initial,
  ...props
}: ComponentProps<typeof ChatComposer> & { initial: string }) {
  const [value, setValue] = useState(initial);
  return (
    <ChatComposer
      value={value}
      onValueChange={setValue}
      resources={resources}
      onSend={send}
      {...props}
    />
  );
}
async function open(
  initial: string,
  start = initial.length,
  end = start,
  props: Partial<ComponentProps<typeof ChatComposer>> = {},
) {
  await act(() => root.render(<Draft initial={initial} {...props} />));
  const input = host.querySelector("textarea")!;
  await act(() => {
    input.setSelectionRange(start, end);
    input.focus();
  });
  return input;
}
function key(node: HTMLElement, key: string, options?: KeyboardEventInit) {
  return act(() => {
    node.dispatchEvent(
      new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...options,
      }),
    );
  });
}
function options() {
  return [...host.querySelectorAll("[role=option]")].map(
    (row) => row.textContent,
  );
}
it("uses colon to select a kind and insert an accessible Memo without sending", async () => {
  const input = await open("Check : next", 7);
  expect(options()).toEqual(["MemoSearch accessible memos"]);
  await key(input, "Enter");
  expect(input.value).toBe("Check :memo[ next");
  expect(options()).toEqual(["PR checklist", "Test results"]);
  await key(input, "ArrowDown");
  await key(input, "Tab");
  expect(input.value).toBe("Check :memo[ci] next");
  expect(input.selectionStart).toBe("Check :memo[ci]".length);
  expect(document.activeElement).toBe(input);
  expect(options()).toEqual([]);
  expect(send).not.toHaveBeenCalled();
});
it("replaces the selected suffix of an @ mention and preserves the following words", async () => {
  const input = await open("Ask @prOld first", 7, 10);
  expect(options()).toEqual(["PR reviewer"]);
  await act(() =>
    host.querySelector<HTMLButtonElement>("[role=option]")!.click(),
  );
  expect(input.value).toBe("Ask @reviewer first");
  expect(input.selectionStart).toBe("Ask @reviewer".length);
});
it("replaces an existing bracketed reference including its closing bracket", async () => {
  const input = await open("Read :note[prold] again", "Read :note[pr".length);
  await key(input, "Enter");
  expect(input.value).toBe("Read :memo[pr] again");
});
it("keeps inaccessible and overlength references out and does not send an empty menu", async () => {
  const input = await open(":memo nosuch");
  expect(host.textContent).toContain("No accessible matches");
  await key(input, "Enter");
  expect(send).not.toHaveBeenCalled();
  await key(input, "Escape");
  expect(host.querySelector("[role=listbox]")).toBeNull();
  await key(input, "Enter");
  expect(send).toHaveBeenCalledOnce();
  await act(() =>
    root.render(<Draft key="small" initial="@pr" maxLength={4} />),
  );
  const small = host.querySelector("textarea")!;
  await act(() => small.focus());
  await key(small, "Tab");
  expect(small.value).toBe("@pr");
});
it("drops old options and pending selections when access changes or the host becomes read-only", async () => {
  const input = await open(":memo");
  expect(options()).toHaveLength(2);
  await act(() =>
    root.render(
      <Draft initial=":memo" resources={{ scopeKey: "other", options: [] }} />,
    ),
  );
  expect(host.querySelector("[role=listbox]")).toBeNull();
  await act(() => root.render(<Draft initial=":memo" readOnly />));
  expect(input.disabled).toBe(true);
  expect(options()).toEqual([]);
});
it("leaves IME confirmation and Shift+Enter to the textarea", async () => {
  const input = await open(":memo");
  await act(() => {
    input.dispatchEvent(
      new CompositionEvent("compositionstart", { bubbles: true }),
    );
  });
  expect(host.querySelector("[role=listbox]")).toBeNull();
  await key(input, "Enter", { isComposing: true });
  await key(input, "Enter", { keyCode: 229 });
  await act(() => {
    input.dispatchEvent(
      new CompositionEvent("compositionend", { bubbles: true }),
    );
  });
  await key(input, "Enter", { shiftKey: true });
  expect(input.value).toBe(":memo");
  expect(send).not.toHaveBeenCalled();
});
it.each([
  "person@example.org",
  "https://example.com:44",
  "Use `:memo",
  "\n```ts\n:memo",
])("leaves literal text alone in %s", async (text) => {
  await open(text);
  expect(host.querySelector("[role=listbox]")).toBeNull();
});
it("opens native permissions and only calls the host when the user chooses a different level", async () => {
  const change = vi.fn();
  const input = await open("Check", 5, 5, {
    permissions: { value: "read-only", onChange: change },
  });
  const trigger = host.querySelector<HTMLButtonElement>(
    '[aria-label="Permissions: Read only"]',
  )!;
  await act(() => trigger.click());
  const rows = host.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]");
  expect(rows[0].getAttribute("aria-checked")).toBe("true");
  expect(document.activeElement).toBe(rows[0]);
  await key(rows[0], "End");
  expect(document.activeElement).toBe(rows[1]);
  expect(change).not.toHaveBeenCalled();
  await key(rows[1], "Escape");
  expect(document.activeElement).toBe(trigger);
  await act(() => trigger.click());
  await act(() =>
    host.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]")[1].click(),
  );
  expect(change).toHaveBeenCalledExactlyOnceWith("full-access");
  await act(() =>
    root.render(
      <Draft
        initial="Check"
        status="submitting"
        permissions={{ value: "read-only", onChange: change }}
      />,
    ),
  );
  expect(trigger.disabled).toBe(true);
  expect(input.readOnly).toBe(false);
});

it("uses the native waiting hint and keeps an explicit host placeholder and length", async () => {
  const input = await open("", 0, 0, { status: "streaming" });
  expect(input.placeholder).toBe("Steer the agent…");
  await act(() =>
    root.render(
      <Draft initial="" status="submitting" maxLength={4000} placeholder="" />,
    ),
  );
  expect(input.placeholder).toBe("");
  expect(input.maxLength).toBe(4000);
  await act(() => root.render(<Draft initial="" status="idle" />));
  expect(input.placeholder).toBe("Write a message…");
});

it("routes a leading command to the host without sending, even without resources", async () => {
  const onSelect = vi.fn();
  const commands = {
    scopeKey: "chat",
    options: [
      { name: "review", description: "Review changes" },
      { name: "retry", description: "Retry tests" },
    ],
    onSelect,
  };
  const input = await open("/re", 3, 3, { commands, resources: undefined });
  expect(options()).toHaveLength(2);
  await key(input, "ArrowDown");
  await key(input, "Enter", { isComposing: true });
  expect(onSelect).not.toHaveBeenCalled();
  await key(input, "Enter");
  expect(onSelect).toHaveBeenCalledExactlyOnceWith("retry");
  expect(send).not.toHaveBeenCalled();
  expect(options()).toHaveLength(0);
  expect(document.activeElement).toBe(input);
});

it("keeps slashes in prose and paths literal", async () => {
  const input = await open("See /review", 11, 11, {
    commands: {
      scopeKey: "a",
      options: [{ name: "review", description: "Review" }],
      onSelect: vi.fn(),
    },
  });
  expect(options()).toHaveLength(0);
  await key(input, "Enter");
  expect(send).toHaveBeenCalledOnce();
});

it.each(["/re", "/unknown", "/review login"])(
  "never sends %s on blur or modified Enter",
  async (value) => {
    const commands = {
      scopeKey: "release",
      options: [{ name: "review", description: "Review a PR" }],
      onSelect: vi.fn(),
      onOpenChange: vi.fn(),
    };
    const inputRef = { current: null };
    const input = await open(value, value.length, value.length, {
      commands,
      inputRef,
    });
    expect(inputRef.current).toBe(input);
    await key(input, "Enter", { ctrlKey: true });
    await key(input, "Enter", { metaKey: true });
    if (value.includes(" ")) {
      await key(input, "Enter");
      expect(commands.onSelect).toHaveBeenCalledWith("review", "login");
    } else {
      await key(input, "Escape");
      expect(commands.onOpenChange).toHaveBeenCalledOnce();
    }
    await act(() => input.blur());
    await act(() =>
      host
        .querySelector<HTMLButtonElement>('[aria-label="Send message"]')!
        .click(),
    );
    expect(send).not.toHaveBeenCalled();
  },
);

it("reserves namespace Backspace for an idle editor at a collapsed start", async () => {
  const namespace = {
    value: "release",
    options: [{ slug: "release", name: "Release" }],
    onChange: vi.fn(),
  };
  const input = await open("Draft", 0, 2, { namespace });
  const search = () => host.querySelector('[role="combobox"]');
  await key(input, "Backspace");
  expect(search()).toBeNull();
  input.setSelectionRange(0, 0);
  for (const modifier of [
    { isComposing: true },
    { metaKey: true },
    { altKey: true },
    { ctrlKey: true },
  ]) {
    await key(input, "Backspace", modifier);
    expect(search()).toBeNull();
  }
  await key(input, "Backspace");
  expect(search()).toBe(document.activeElement);
  await key(search() as HTMLElement, "Escape");
  expect(input).toBe(document.activeElement);
  expect(input.value).toBe("Draft");
  await open("Draft", 0, 0, { namespace, status: "streaming" });
  await key(input, "Backspace");
  expect(search()).toBeNull();
  expect(namespace.onChange).not.toHaveBeenCalled();
});

it("renders named composer slots and keeps the trailing input control clear of text", async () => {
  await open("A long draft", 0, 0, {
    eyebrowLeading: <span>Medium (default)</span>,
    eyebrowTrailing: <span>12k tokens</span>,
    inputTrailing: <button type="button">Expand</button>,
    footerLeading: <button type="button">Attach</button>,
    footerTrailing: <button type="button">History</button>,
    statusLabel: null,
  });
  expect(
    host.querySelector('[data-chat-composer-slot="eyebrow"]')?.textContent,
  ).toBe("Medium (default)12k tokens");
  expect(
    host.querySelector('[data-chat-composer-slot="eyebrow"]')?.className,
  ).not.toContain("absolute");
  expect(
    host.querySelector('[data-chat-composer-slot="eyebrow-leading"]')
      ?.className,
  ).not.toMatch(/rounded|border|bg-|shadow|backdrop/);
  expect(host.querySelector("[data-chat-editor-surface]")?.className).toContain(
    "pt-3",
  );
  expect(
    host.querySelector('[data-chat-composer-slot="input-trailing"]')
      ?.textContent,
  ).toBe("Expand");
  expect(
    host.querySelector('[data-chat-composer-slot="footer-leading"]')
      ?.textContent,
  ).toBe("Attach");
  expect(
    host.querySelector('[data-chat-composer-slot="footer-trailing"]')
      ?.textContent,
  ).toContain("History");
  expect(
    host.querySelector('[data-chat-composer-slot="footer-leading"]')
      ?.textContent,
  ).not.toContain("Thinking");
  expect(host.querySelector("textarea")?.style.paddingInlineEnd).toBe("32px");
});

it("keeps the eyebrow directly above and outside the editor after tall starters", async () => {
  await open("", 0, 0, {
    beforeInput: (
      <div data-starters style={{ height: 500 }}>
        Suggestions
      </div>
    ),
    eyebrowLeading: <button type="button">Model</button>,
    eyebrowTrailing: <span>12k tokens</span>,
  });
  const editor = host.querySelector("[data-chat-editor-surface]");
  const eyebrow = host.querySelector('[data-chat-composer-slot="eyebrow"]');
  const starters = host.querySelector("[data-starters]");
  expect(eyebrow?.nextElementSibling).toBe(editor);
  expect(editor?.contains(eyebrow)).toBe(false);
  expect(eyebrow?.parentElement).toBe(editor?.parentElement);
  expect(editor?.contains(starters)).toBe(false);
  expect(starters?.compareDocumentPosition(editor!)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(host.querySelectorAll("textarea")).toHaveLength(1);
});

it("keeps Expand in the editor corner when attachments and tools precede the input", async () => {
  const input = await open("Retained draft", 0, 0, {
    eyebrowLeading: <span>Model</span>,
    inputTrailing: <button type="button">Expand</button>,
    toolbar: <button type="button">Permissions</button>,
    attachments: <span>Attached Memo</span>,
  });
  const editor = host.querySelector("[data-chat-editor-surface]");
  const control = host.querySelector(
    '[data-chat-composer-slot="input-trailing"]',
  );
  expect(control?.parentElement).toBe(editor);
  expect(control?.className).toContain("top-3");
  expect(control?.className).toContain("end-[14px]");
  expect(host.querySelector('[aria-label="Attachments"]')?.className).toContain(
    "pe-8",
  );
  expect(
    host.querySelector('[aria-label="Composer tools"]')?.className,
  ).toContain("pe-8");
  await open("Retained draft", 0, 0, {
    eyebrowLeading: <span>Reading…</span>,
    inputTrailing: <button type="button">Collapse</button>,
    status: "streaming",
  });
  expect(host.querySelector("textarea")).toBe(input);
  expect(input.value).toBe("Retained draft");
  expect(document.activeElement).toBe(input);
});

it("places controls between the eyebrow and the editor without replacing the draft", async () => {
  const props = {
    eyebrowLeading: <span>Model</span>,
    inputTrailing: <button type="button">Expand</button>,
  };
  const input = await open("Retained draft", 2, 5, props);
  await act(() =>
    root.render(
      <Draft
        initial=""
        {...props}
        aboveEditor={<button type="button">Pause</button>}
      />,
    ),
  );
  const editor = host.querySelector("[data-chat-editor-surface]")!;
  const row = host.querySelector('[data-chat-composer-slot="above-editor"]')!;
  expect(row.textContent).toBe("Pause");
  expect(row.previousElementSibling?.textContent).toBe("Model");
  expect(row.nextElementSibling).toBe(editor);
  expect(
    editor.querySelector('[data-chat-composer-slot="input-trailing"]')
      ?.parentElement,
  ).toBe(editor);
  expect(host.querySelector("textarea")).toBe(input);
  expect(input.value).toBe("Retained draft");
  expect(document.activeElement).toBe(input);
  expect([input.selectionStart, input.selectionEnd]).toEqual([2, 5]);
});
