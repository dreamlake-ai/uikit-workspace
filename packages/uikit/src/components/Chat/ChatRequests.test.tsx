// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import {
  ChatDecision,
  ChatInputRequest,
  type ChatApprovalRequest,
  type ChatInformationRequest,
  type ChatDecisionStatus,
} from "./legacy";

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});
const q: ChatInformationRequest = {
  kind: "input",
  requestId: "question",
  callId: "call",
  title: "Which check?",
  status: "pending",
  input: {
    kind: "choice",
    choices: [
      { id: "unit", label: "Unit tests" },
      { id: "browser", label: "Browser tests" },
    ],
    allowText: true,
  },
};
const submit = () =>
  act(() =>
    host
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
async function type(value: string) {
  const field = host.querySelector("textarea")!;
  await act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

it("requires an explicit answer, preserves exact text, and retries only the same open request", async () => {
  const onAnswer = vi.fn();
  const render = async (request: ChatInformationRequest, props = {}) =>
    act(() =>
      root.render(
        <ChatInputRequest request={request} onAnswer={onAnswer} {...props} />,
      ),
    );
  await render(q);
  expect(host.querySelector("button")!.disabled).toBe(true);
  await act(() =>
    host.querySelector<HTMLInputElement>('input[value="unit"]')!.click(),
  );
  expect(onAnswer).not.toHaveBeenCalled();
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith("question", {
    choiceIds: ["unit"],
  });
  await type("  测试\nresults  ");
  expect(host.querySelector<HTMLInputElement>("input")!.checked).toBe(false);
  await render(q, { busy: true });
  await submit();
  expect(onAnswer).toHaveBeenCalledTimes(1);
  await render(q, { error: "Answer was not confirmed." });
  expect(host.querySelector('[role="alert"]')!.textContent).toBe(
    "Answer was not confirmed.",
  );
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith("question", {
    choiceIds: [],
    text: "  测试\nresults  ",
  });
  await render({ ...q, requestId: "another" });
  expect(host.querySelector("textarea")!.value).toBe("");
  await type("draft");
  await render({ ...q, requestId: "another", status: "answered" });
  expect(host.querySelector("form")).toBeNull();
  await render({ ...q, requestId: "another" });
  expect(host.querySelector("textarea")!.value).toBe("");
});

it("preserves multiple selected IDs plus a written answer and renders saved and closed questions without controls", async () => {
  const onAnswer = vi.fn();
  const multiple: ChatInformationRequest = {
    ...q,
    input: {
      kind: "choice",
      choices: [
        { id: "u", label: "Unit" },
        { id: "b", label: "Browser" },
      ],
      multiple: true,
      allowText: true,
    },
    status: "continued",
  };
  await act(() =>
    root.render(<ChatInputRequest request={multiple} onAnswer={onAnswer} />),
  );
  for (const checkbox of host.querySelectorAll<HTMLInputElement>("input"))
    await act(() => checkbox.click());
  await type("cover smoke too");
  await submit();
  expect(onAnswer).toHaveBeenCalledWith("question", {
    choiceIds: ["u", "b"],
    text: "cover smoke too",
  });
  for (const status of [
    "pending",
    "answered",
    "expired",
    "cancelled",
    "failed",
    "unknown",
  ] as const) {
    await act(() =>
      root.render(
        <ChatInputRequest
          request={{ ...q, status }}
          readOnly={status === "pending"}
          onAnswer={onAnswer}
        />,
      ),
    );
    expect(host.querySelector("form,button,input,textarea")).toBeNull();
    expect(host.textContent).toContain("Unit tests");
  }
  expect(onAnswer).toHaveBeenCalledTimes(1);
});

it("keeps unknown and closed decisions distinct from a pending or completed tool; only supplied pending actions are reachable", async () => {
  const onAllow = vi.fn(),
    onDeny = vi.fn();
  const render = (status: ChatDecisionStatus, props = {}) =>
    act(() =>
      root.render(
        <ChatDecision
          request={{
            kind: "approval",
            requestId: "r",
            title: "Review access",
            status,
          }}
          onAllow={onAllow}
          onDeny={onDeny}
          {...props}
        />,
      ),
    );
  await render("unknown");
  expect(host.textContent).toContain("Status unavailable");
  expect(host.querySelector("button")).toBeNull();
  for (const status of [
    "allowed",
    "allowed-once",
    "denied",
    "expired",
    "cancelled",
    "failed",
    "unavailable",
  ] as const) {
    await render(status);
    expect(host.querySelector("button")).toBeNull();
  }
  await render("pending", { readOnly: true });
  expect(host.querySelector("button")).toBeNull();
  await render("pending", { allowDisabled: true, error: "Not confirmed" });
  const [allow, deny] = host.querySelectorAll("button");
  expect(allow.textContent).toBe("Allow");
  expect(deny.textContent).toBe("Deny");
  expect(allow.disabled).toBe(true);
  await act(() => deny.click());
  expect(onDeny).toHaveBeenCalledOnce();
  expect(onAllow).not.toHaveBeenCalled();
  await render("pending", { busy: true });
  expect(
    Array.from(host.querySelectorAll("button")).every((b) => b.disabled),
  ).toBe(true);
});

it("keeps unrecognized network statuses and missing request IDs inert while preserving the legacy title default", async () => {
  const action = vi.fn();
  for (const malformed of [
    { requestId: "request" },
    { requestId: "request", status: "deferred" },
    { requestId: "request", status: "constructor" },
    { requestId: "request", status: ["pending"] },
    { status: "pending" },
    { status: "pending", requestId: " " },
  ]) {
    const request = { title: "Review scope", ...malformed };
    await act(() =>
      root.render(
        <>
          <ChatDecision
            request={{ ...request, kind: "approval" } as ChatApprovalRequest}
            onAllow={action}
            onDeny={action}
          />
          <ChatInputRequest
            request={
              {
                ...request,
                kind: "input",
                input: { kind: "text" },
              } as ChatInformationRequest
            }
            onAnswer={action}
          />
        </>,
      ),
    );
    expect(
      Array.from(
        host.querySelectorAll('[role="status"]'),
        (n) => n.textContent,
      ),
    ).toEqual(["Status unavailable", "Status unavailable"]);
    expect(host.querySelector("button,form,input,textarea")).toBeNull();
  }
  await act(() =>
    root.render(<ChatDecision title="Review scope" onAllow={action} />),
  );
  expect(host.querySelector("button")!.textContent).toBe("Allow");
  await act(() => host.querySelector("button")!.click());
  expect(action).toHaveBeenCalledOnce();
});

it("keeps keyboard focus on the named request status when an action disappears or becomes busy and leaves other focus alone", async () => {
  const outside = document.createElement("button");
  document.body.append(outside);
  const onAction = vi.fn();
  const draw = (state: "pending" | "closed" | "busy" | "saved") =>
    act(() =>
      root.render(
        <>
          <ChatDecision
            title="Review the trace"
            busy={state === "busy"}
            status={state === "closed" ? "denied" : "pending"}
            readOnly={state === "saved"}
            onAllow={onAction}
          />
          <ChatInputRequest
            request={{
              ...q,
              status: state === "closed" ? "answered" : "pending",
            }}
            readOnly={state === "saved"}
            busy={state === "busy"}
            onAnswer={onAction}
          />
        </>,
      ),
    );
  await draw("pending");
  host.querySelector("button")!.focus();
  await draw("busy");
  expect(document.activeElement).toBe(host.querySelector('[role="status"]'));
  expect(document.activeElement!.getAttribute("aria-label")).toContain(
    "Review the trace",
  );
  await draw("pending");
  host.querySelector("textarea")!.focus();
  await draw("closed");
  expect(document.activeElement!.getAttribute("aria-label")).toBe(
    "Which check?, Answered",
  );
  await draw("pending");
  host.querySelector("input")!.focus();
  await draw("saved");
  expect(document.activeElement!.getAttribute("aria-label")).toBe(
    "Which check?, Recorded as waiting for an answer",
  );
  expect(host.textContent).toContain("Recorded as awaiting approval");
  await draw("pending");
  outside.focus();
  await draw("closed");
  expect(document.activeElement).toBe(outside);
  expect(onAction).not.toHaveBeenCalled();
  outside.remove();
});
