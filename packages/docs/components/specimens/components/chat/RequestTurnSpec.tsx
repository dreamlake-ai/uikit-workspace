import { useState } from "react";
import {
  AgentChatTurn,
  ChatDecision,
  ChatInputRequest,
  ChatTranscript,
  type ChatRequestView,
} from "@dreamlake/uikit";

const initial: ChatRequestView[] = [
  {
    kind: "input",
    requestId: "reports/target",
    callId: "reports",
    title: "Which test report should I compare?",
    status: "pending",
    input: {
      kind: "choice",
      choices: [
        { id: "unit", label: "Unit tests" },
        { id: "browser", label: "Browser tests" },
      ],
    },
  },
  {
    kind: "approval",
    requestId: "report-access",
    title: "Allow the reviewer to read the release project?",
    status: "pending",
  },
];

export function RequestTurnSpec() {
  const [requests, setRequests] = useState(initial);
  return (
    <ChatTranscript label="Report review" className="w-full">
      <AgentChatTurn
        request={{
          sender: "Morgan",
          source: "Help me review the test reports.",
        }}
        results={
          <div className="grid min-w-0 gap-3">
            {requests.map((request) =>
              request.kind === "input" ? (
                <ChatInputRequest
                  key={request.requestId}
                  request={request}
                  onAnswer={(id) =>
                    setRequests((current) =>
                      current.map((row) =>
                        row.kind === "input" && row.requestId === id
                          ? { ...row, status: "answered" }
                          : row,
                      ),
                    )
                  }
                />
              ) : (
                <ChatDecision
                  key={request.requestId}
                  request={request}
                  onAllow={() =>
                    setRequests((current) =>
                      current.map((row) =>
                        row.requestId === request.requestId &&
                        row.kind === "approval"
                          ? { ...row, status: "allowed" }
                          : row,
                      ),
                    )
                  }
                  onDeny={() =>
                    setRequests((current) =>
                      current.map((row) =>
                        row.requestId === request.requestId &&
                        row.kind === "approval"
                          ? { ...row, status: "denied" }
                          : row,
                      ),
                    )
                  }
                />
              ),
            )}
          </div>
        }
      />
    </ChatTranscript>
  );
}
