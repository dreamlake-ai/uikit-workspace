import { useState } from "react";
import { ChatQuestions, type ChatQuestionItem } from "@dreamlake/uikit/chat";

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
  if (submitted)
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
          onClick={() => setSubmitted(undefined)}
        >
          Start again
        </button>
      </div>
    );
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
