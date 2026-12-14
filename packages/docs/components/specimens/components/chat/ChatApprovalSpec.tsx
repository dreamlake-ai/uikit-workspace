import { useEffect, useState } from "react";
import { ChatApproval, type ChatDecisionStatus } from "@dreamlake/uikit/chat";

export function ChatApprovalSpec() {
  const [status, setStatus] = useState<ChatDecisionStatus>("pending");
  const [submitting, setSubmitting] = useState<"allowed-once" | "denied">();

  useEffect(() => {
    if (!submitting) return;
    // Keep the busy state visible briefly in this local example.
    const timer = window.setTimeout(() => {
      setStatus(submitting);
      setSubmitting(undefined);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [submitting]);

  return (
    <div className="space-y-3">
      <ChatApproval
        request={{
          kind: "approval",
          requestId: "preview:trace:421",
          title: "May I open the browser trace for PR #42?",
          status,
        }}
        description="Read the sign-in trace from build 421 once. No other build or file will be opened."
        allowLabel="Allow once"
        busy={Boolean(submitting)}
        statusLabel={submitting ? "Submitting your decision" : undefined}
        onAllow={() => setSubmitting("allowed-once")}
        onDeny={() => setSubmitting("denied")}
      />
      <ChatApproval
        request={{
          kind: "approval",
          requestId: "preview:trace:420",
          title: "Read the passing trace from build 420",
          status: "allowed-once",
        }}
        description="The reviewer compared the original cookie path with the latest run."
        readOnly
      />
      <ChatApproval
        request={{
          kind: "approval",
          requestId: "preview:trace:419",
          title: "Download the expired log from build 419",
          status: "expired",
        }}
        readOnly
      />
    </div>
  );
}
