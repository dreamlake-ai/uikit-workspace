import { useState } from "react";
import { ChatDecision, type ChatApprovalRequest } from "@dreamlake/uikit";

export function ChatDecisionSpec() {
  const [status, setStatus] =
    useState<ChatApprovalRequest["status"]>("pending");
  return (
    <div className="space-y-3">
      <ChatDecision
        request={{
          kind: "approval",
          requestId: "preview:review",
          title: "Allow the reviewer to read this project?",
          status,
        }}
        description="This local example changes only the decision shown here."
        onAllow={() => setStatus("allowed")}
        onDeny={() => setStatus("denied")}
      />
      <ChatDecision
        title="Earlier browser log request"
        status="unknown"
        readOnly
        description="The saved review includes the request. Its outcome is unknown."
      />
    </div>
  );
}
