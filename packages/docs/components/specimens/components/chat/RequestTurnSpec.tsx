import { useState } from "react";
import {
  ChatApproval,
  ChatPanel,
  ChatQuestions,
  ChatReply,
  type ChatQuestionItem,
  type ChatDecisionStatus,
} from "@dreamlake/uikit/chat";
const scope = {
  sourceId: "local",
  sessionId: "release",
  turnId: "review",
  callId: "report-scope",
};
const initial: ChatQuestionItem[] = [
  {
    tabLabel: "Reports",
    request: {
      kind: "input",
      requestId: "reports",
      questionId: "reports",
      callId: scope.callId,
      title: "Which checks should I include?",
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
      requestId: "branch",
      questionId: "branch",
      callId: scope.callId,
      title: "Which branch should I compare?",
      status: "pending",
      input: { kind: "text" },
    },
  },
];
export function RequestTurnSpec() {
  const [items, setItems] = useState(initial);
  const [status, setStatus] = useState<ChatDecisionStatus>("pending");
  return (
    <ChatPanel
      heading={{ title: "Review settings" }}
      appearance="embedded"
      className="h-96"
      followOutput={false}
    >
      <div className="grid gap-3 px-3">
        <ChatReply source="Choose the reports and branch for this comparison." />
        <ChatQuestions
          scope={scope}
          questions={items}
          onAnswer={(target) =>
            setItems((prev) =>
              prev.map((item) =>
                item.request.requestId === target.requestId
                  ? {
                      ...item,
                      request: { ...item.request, status: "answered" },
                    }
                  : item,
              ),
            )
          }
        />
        <ChatApproval
          request={{
            kind: "approval",
            requestId: "trace",
            title: "Allow access to the test trace?",
            status,
          }}
          description="This decision covers one trace for PR #42."
          onAllow={() => setStatus("allowed-once")}
          onDeny={() => setStatus("denied")}
        />
      </div>
    </ChatPanel>
  );
}
