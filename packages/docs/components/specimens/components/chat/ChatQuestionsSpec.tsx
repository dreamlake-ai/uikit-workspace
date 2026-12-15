import { useState } from "react";
import {
  ChatPanel,
  ChatBubble,
  ChatReply,
  ChatQuestions,
  type ChatQuestionItem,
} from "@dreamlake/uikit/chat";

const scope = {
  sourceId: "local-review",
  sessionId: "release",
  turnId: "pr-42",
  callId: "compare",
};
const questions: ChatQuestionItem[] = [
  {
    tabLabel: "Baseline",
    request: {
      kind: "input",
      requestId: "review",
      questionId: "base",
      callId: scope.callId,
      title: "Which baseline should I compare PR #42 against?",
      status: "pending",
      input: {
        kind: "choice",
        allowText: true,
        choices: [
          {
            id: "main",
            label: "Latest main build",
            description:
              "Compare with build 420 to isolate changes in this PR.",
          },
          {
            id: "stable",
            label: "Last production release",
            description: "Include all changes since the last deployment.",
          },
        ],
      },
    },
  },
  {
    tabLabel: "Checks",
    request: {
      kind: "input",
      requestId: "review",
      questionId: "checks",
      callId: scope.callId,
      title: "Which checks should I include?",
      status: "pending",
      input: {
        kind: "choice",
        allowText: true,
        multiple: true,
        choices: [
          {
            id: "unit",
            label: "Unit tests",
            description: "Check session expiry and redirect handling.",
          },
          {
            id: "browser",
            label: "Browser sign-in",
            description: "Follow the login flow through to the dashboard.",
          },
          {
            id: "mobile",
            label: "Mobile layout",
            description: "Check the sign-in form at 390 px.",
          },
        ],
      },
    },
  },
  {
    tabLabel: "Report",
    request: {
      kind: "input",
      requestId: "review",
      questionId: "report",
      callId: scope.callId,
      title: "What should the release note highlight?",
      status: "pending",
      input: { kind: "text" },
    },
  },
];
export function ChatQuestionsSpec() {
  const [submitted, setSubmitted] = useState<string[]>();
  const { selectedId, panelProps } = ChatPanel.useSessions([
    { id: "release", title: "PR #42" },
    { id: "trace", title: "Sign-in trace" },
  ]);
  return (
    <ChatPanel
      {...panelProps}
      aria-label="Review scope"
      className="mx-auto h-[min(40rem,85svh)] sm:h-[min(37rem,85svh)] w-full max-w-xl"
    >
      <div className="px-[13px] py-3">
        <div hidden={selectedId !== "release"}>
          <ChatBubble
            className="px-3"
            sender="You"
            source="Compare PR #42 and draft the release note."
          />
          <ChatReply
            className="px-3"
            sender="Release reviewer"
            source="I need three details before I run the comparison."
          />
          {submitted ? (
            <div className="rounded-xl bg-uikit-ink-5 p-3">
              <Answers
                submitted={submitted}
                reset={() => setSubmitted(undefined)}
              />
            </div>
          ) : (
            <ReviewQuestions setSubmitted={setSubmitted} />
          )}
        </div>
        {selectedId === "trace" && (
          <>
            <ChatBubble sender="You" source="Where did sign-in stop?" />
            <ChatReply
              sender="Browser reviewer"
              source="Build 421 returned to the login form after the callback. Build 420 reached the dashboard."
            />
          </>
        )}
      </div>
    </ChatPanel>
  );
}
function Answers({
  submitted,
  reset,
}: {
  submitted: string[];
  reset: () => void;
}) {
  return (
    <div className="grid gap-3 text-uikit-13">
      <span role="status">All three answers submitted together.</span>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        {submitted.map((answer, index) => (
          <div key={index} className="contents">
            <dt className="text-uikit-muted">{questions[index].tabLabel}</dt>
            <dd className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
              {answer}
            </dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        className="text-uikit-muted hover:underline"
        onClick={reset}
      >
        Start again
      </button>
    </div>
  );
}
function ReviewQuestions({
  setSubmitted,
}: {
  setSubmitted: (answers: string[]) => void;
}) {
  return (
    <ChatQuestions
      scope={scope}
      questions={questions}
      onSubmitAnswers={(answers) =>
        setSubmitted(
          answers.map(({ answer }, index) => {
            const input = questions[index].request.input;
            const labels =
              input.kind === "choice"
                ? input.choices
                    .filter((choice) => answer.choiceIds.includes(choice.id))
                    .map((choice) => choice.label)
                : [];
            return [...labels, answer.text].filter(Boolean).join(", ");
          }),
        )
      }
    />
  );
}
