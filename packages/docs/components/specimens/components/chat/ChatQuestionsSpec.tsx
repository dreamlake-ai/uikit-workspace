import { useState } from "react";
import {
  ChatQuestions,
  type ChatQuestionItem,
  type ChatQuestionScope,
} from "@dreamlake/uikit/chat";

const scope: ChatQuestionScope = {
  sourceId: "local-review",
  sessionId: "release",
  turnId: "pr-24",
  callId: "review-settings",
};
const questions: ChatQuestionItem[] = [
  {
    tabLabel: "Reports",
    request: {
      kind: "input",
      requestId: "review-scope",
      questionId: "reports",
      callId: scope.callId,
      title: "Which reports should I compare?",
      status: "pending",
      input: {
        kind: "choice",
        choices: [
          { id: "unit", label: "Unit tests" },
          { id: "browser", label: "Browser checks" },
        ],
        multiple: true,
        allowText: true,
      },
    },
  },
  {
    tabLabel: "Branch",
    request: {
      kind: "input",
      requestId: "review-branch",
      questionId: "branch",
      callId: scope.callId,
      title: "Which branch should I use?",
      status: "pending",
      input: { kind: "text" },
    },
  },
];

export function ChatQuestionsSpec() {
  const [items, setItems] = useState(questions);
  return (
    <ChatQuestions
      scope={scope}
      questions={items}
      onAnswer={(target) => {
        setItems((current) =>
          current.map((item) =>
            item.request.requestId === target.requestId &&
            item.request.questionId === target.questionId
              ? { request: { ...item.request, status: "answered" } }
              : item,
          ),
        );
      }}
    />
  );
}
