import { useEffect, useState } from "react";
import { ChatDecision, type ChatDecisionStatus } from "@dreamlake/uikit";

export function ChatDecisionHistorySpec() {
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
      <ChatDecision
        request={{
          kind: "approval",
          requestId: "preview:trace:24",
          title: "May I open the browser trace for PR 24?",
          status,
        }}
        description="This decision covers one trace."
        allowLabel="Allow once"
        busy={Boolean(submitting)}
        statusLabel={submitting ? "Submitting your decision" : undefined}
        onAllow={() => setSubmitting("allowed-once")}
        onDeny={() => setSubmitting("denied")}
      />
      <ChatDecision
        request={{
          kind: "approval",
          requestId: "preview:trace:19",
          title: "Open the browser trace for PR 19",
          status: "allowed-once",
        }}
        description="The saved receipt records permission for that trace."
        readOnly
      />
      <ChatDecision
        request={{
          kind: "approval",
          requestId: "preview:trace:16",
          title: "Open the browser trace for PR 16",
          status: "expired",
        }}
        readOnly
      />
    </div>
  );
}
