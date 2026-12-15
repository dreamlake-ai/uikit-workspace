// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import {
  ChatQuestions,
  type ChatQuestionItem,
  type ChatQuestionsProps,
} from "./ChatQuestions";

let host: HTMLElement, root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("main");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});
const scope = {
  sourceId: "dsh",
  sessionId: "release",
  turnId: "tests",
  callId: "ask",
};
const choice: ChatQuestionItem = {
  request: {
    kind: "input",
    requestId: "r",
    questionId: "checks",
    callId: "ask",
    title: "Which checks?",
    status: "pending",
    input: {
      kind: "choice",
      multiple: true,
      allowText: true,
      choices: [
        { id: "unit", label: "Unit tests" },
        { id: "smoke", label: "Smoke tests" },
      ],
    },
  },
};
const text: ChatQuestionItem = {
  request: {
    kind: "input",
    requestId: "r",
    questionId: "branch",
    callId: "ask",
    title: "Which branch?",
    status: "continued",
    input: { kind: "text" },
  },
};
const draw = (props: Partial<ChatQuestionsProps> = {}) =>
  act(() =>
    root.render(
      <ChatQuestions scope={scope} questions={[choice, text]} {...props} />,
    ),
  );
const steps = () =>
  Array.from(host.querySelectorAll<HTMLElement>("[data-chat-question-step]"));
const active = () =>
  host.querySelector<HTMLElement>("[data-chat-question-panel]:not([hidden])")!;
const send = (container: HTMLElement) =>
  act(() =>
    container
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
async function write(container: HTMLElement, value: string) {
  const field = container.querySelector("textarea")!;
  await act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

it("preserves each draft through step changes and reordering, then submits only the selected scoped answer", async () => {
  const onAnswer = vi.fn();
  await draw({ onAnswer });
  expect(steps()).toHaveLength(2);
  await act(() =>
    active().querySelector<HTMLInputElement>('input[value="unit"]')!.click(),
  );
  await write(active(), "Add the smoke build.");
  await act(() => {
    steps()[0].focus();
    steps()[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
  });
  expect(steps()[1]).toBe(document.activeElement);
  await write(active(), "release/24");
  const hidden = host.querySelector<HTMLElement>(
    "[data-chat-question-panel][hidden]",
  )!;
  await send(hidden);
  expect(onAnswer).not.toHaveBeenCalled();
  await draw({ questions: [text, choice], onAnswer });
  expect(active().querySelector("textarea")!.value).toBe("release/24");
  await send(active());
  expect(onAnswer).toHaveBeenLastCalledWith(
    { ...scope, requestId: "r", questionId: "branch" },
    { choiceIds: [], text: "release/24" },
  );
  await act(() => steps()[1].click());
  expect(
    active().querySelector<HTMLInputElement>('input[value="unit"]')!.checked,
  ).toBe(true);
  expect(active().querySelector("textarea")!.value).toBe(
    "Add the smoke build.",
  );
  await send(active());
  expect(onAnswer).toHaveBeenLastCalledWith(
    { ...scope, requestId: "r", questionId: "checks" },
    { choiceIds: ["unit"], text: "Add the smoke build." },
  );
});

it("binds once to one explicit scope and clears drafts across sessions, removed questions, and settlement", async () => {
  const onAnswer = vi.fn();
  const changed = { ...scope, sessionId: "other" };
  await draw({ questions: [text], onAnswer });
  expect(steps()).toHaveLength(0);
  await write(host, "first session");
  await draw({ scope: changed, questions: [text], onAnswer });
  expect(host.querySelector("textarea")!.value).toBe("");
  await write(host, "try again");
  await draw({
    scope: changed,
    questions: [{ ...text, error: "Submit again", busy: true }],
    onAnswer,
  });
  expect(host.querySelector('[role="alert"]')!.textContent).toBe(
    "Submit again",
  );
  await send(host);
  expect(onAnswer).not.toHaveBeenCalled();
  await draw({
    scope: changed,
    questions: [{ ...text, disabled: true }],
    onAnswer,
  });
  await send(host);
  expect(onAnswer).not.toHaveBeenCalled();
  await draw({
    scope: changed,
    questions: [{ request: { ...text.request, status: "answered" } }],
    onAnswer,
  });
  expect(host.querySelector("textarea")).toBeNull();
  await draw({ scope: changed, questions: [text], onAnswer });
  expect(host.querySelector("textarea")!.value).toBe("");
  await write(host, "unsent");
  await draw({ scope: changed, questions: [], onAnswer });
  await draw({ scope: changed, questions: [text], onAnswer });
  expect(host.querySelector("textarea")!.value).toBe("");
});

it("shows recorded facts without actions and keeps unsupported targets isolated", async () => {
  const onAnswer = vi.fn();
  await draw();
  expect(host.querySelector("form")).toBeNull();
  expect(host.textContent).toContain("Recorded as waiting for an answer");
  await draw({ onAnswer, readOnly: true });
  expect(host.querySelector("form")).toBeNull();
  const other = {
    request: {
      ...text.request,
      callId: "elsewhere",
      title: "Foreign question",
    },
  };
  const duplicate = {
    request: {
      ...text.request,
      requestId: "other",
      title: "Duplicate question",
    },
  };
  const missing = {
    request: { ...choice.request, requestId: " ", title: "Missing identifier" },
  };
  await draw({ onAnswer, questions: [text, duplicate, other, missing] });
  expect(steps()).toHaveLength(0);
  expect(host.querySelector("form")).toBeNull();
  expect(host.textContent).not.toContain("Foreign question");
  await draw({ scope: { ...scope, sessionId: " " }, onAnswer });
  expect(host.querySelector("form")).toBeNull();
  await draw({ scope: { ...scope, callId: undefined }, onAnswer });
  expect(host.querySelector("form")).toBeNull();
  const good = {
    request: {
      ...text.request,
      requestId: "independent",
      callId: undefined,
      questionId: undefined,
    },
  };
  await draw({
    scope: { ...scope, callId: undefined },
    questions: [good],
    onAnswer,
  });
  await write(host, "main");
  await send(host);
  expect(onAnswer).toHaveBeenCalledWith(
    {
      sourceId: "dsh",
      sessionId: "release",
      turnId: "tests",
      requestId: "independent",
    },
    { choiceIds: [], text: "main" },
  );
});

it("limits answers to the modes advertised by the selected question", async () => {
  const onAnswer = vi.fn();
  const single = {
    request: {
      ...choice.request,
      input: {
        kind: "choice" as const,
        choices: [{ id: "ok", label: "Passed" }],
      },
    },
  };
  await draw({ onAnswer, questions: [single] });
  expect(host.querySelector("textarea")).toBeNull();
  expect(host.querySelector<HTMLInputElement>("input")!.type).toBe("radio");
  await act(() => host.querySelector<HTMLInputElement>("input")!.click());
  await send(host);
  expect(onAnswer).toHaveBeenCalledWith(
    { ...scope, requestId: "r", questionId: "checks" },
    { choiceIds: ["ok"] },
  );
  await draw({ onAnswer, disabled: true, questions: [single] });
  await send(host);
  expect(onAnswer).toHaveBeenCalledTimes(1);
});

it("shows short navigation labels while preserving the question name, title and original offered choices", async () => {
  await draw({
    questions: [
      {
        ...choice,
        tabLabel: "Reports",
        request: { ...choice.request, status: "answered" },
      },
      { ...text, tabLabel: "Branch" },
    ],
  });
  expect(steps().map((t) => t.textContent)).toEqual(["Reports", "Branch"]);
  expect(steps()[0].getAttribute("aria-label")).toBe("Which checks?");
  expect(steps()[0].title).toBe("Which checks?");
  const offered = active().querySelector("ul")!;
  expect(
    document.getElementById(offered.getAttribute("aria-labelledby")!)!
      .textContent,
  ).toBe("Original choices");
  expect(
    Array.from(offered.querySelectorAll("li"), (option) => option.textContent),
  ).toEqual(["Unit tests", "Smoke tests"]);
  expect(
    active().querySelector("input,textarea,button,[aria-selected=true]"),
  ).toBeNull();
  expect(active().textContent).toContain("Answered");
});

it("advances a single choice, preserves edits and submits a complete ordered group only on confirmation", async () => {
  const onSubmitAnswers = vi.fn(),
    onAnswer = vi.fn();
  const one: ChatQuestionItem = {
    request: {
      ...choice.request,
      input: { kind: "choice", choices: [{ id: "unit", label: "Unit" }] },
    },
  };
  await draw({ questions: [one, text], onSubmitAnswers, onAnswer });
  await act(() => active().querySelector("input")!.click());
  expect(steps()[1]).toBe(document.activeElement);
  await write(active(), "  ");
  await send(active());
  expect(onSubmitAnswers).not.toHaveBeenCalled();
  await write(active(), "release");
  await act(() => steps()[0].click());
  expect(active().querySelector("input")!.checked).toBe(true);
  await send(active());
  expect(onSubmitAnswers).toHaveBeenCalledExactlyOnceWith([
    {
      target: { ...scope, requestId: "r", questionId: "checks" },
      answer: { choiceIds: ["unit"] },
    },
    {
      target: { ...scope, requestId: "r", questionId: "branch" },
      answer: { choiceIds: [], text: "release" },
    },
  ]);
  expect(onAnswer).not.toHaveBeenCalled();
});
it("allows several checks before advancing and blocks partial batches after expiry", async () => {
  const onSubmitAnswers = vi.fn();
  await draw({ onSubmitAnswers });
  for (const input of active().querySelectorAll("input"))
    await act(() => input.click());
  expect(active().textContent).toContain("Next question");
  await send(active());
  await write(active(), "release");
  await draw({ onSubmitAnswers, questions: [{ ...choice, busy: true }, text] });
  await send(active());
  expect(onSubmitAnswers).not.toHaveBeenCalled();
  await draw({
    onSubmitAnswers,
    questions: [{ request: { ...choice.request, status: "expired" } }, text],
  });
  await act(() => steps()[1].click());
  expect(active().querySelector("textarea")!.value).toBe("");
  expect(active().querySelector("fieldset")!.disabled).toBe(true);
});
it("waits for a confirmed individual answer before advancing", async () => {
  const onAnswer = vi.fn();
  await draw({ onAnswer });
  await write(active(), "only smoke");
  await send(active());
  expect(active().querySelector("textarea")!.value).toBe("only smoke");
  await draw({
    onAnswer,
    questions: [{ request: { ...choice.request, status: "answered" } }, text],
  });
  expect(active().textContent).toContain("Which branch?");
});
