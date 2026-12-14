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
        choices: [
          { id: "main", label: "Latest main build" },
          { id: "stable", label: "Last production release" },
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
        multiple: true,
        choices: [
          { id: "unit", label: "Unit tests" },
          { id: "browser", label: "Browser sign-in" },
          { id: "mobile", label: "Mobile layout" },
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
  const [submitted, setSubmitted] = useState(false);
  if (submitted)
    return (
      <div className="flex items-center justify-between gap-3 text-uikit-13">
        <span role="status">All three answers submitted together.</span>
        <button
          type="button"
          className="text-uikit-muted hover:underline"
          onClick={() => setSubmitted(false)}
        >
          Start again
        </button>
      </div>
    );
  return (
    <ChatQuestions
      scope={scope}
      questions={questions}
      onSubmitAnswers={() => setSubmitted(true)}
    />
  );
}
