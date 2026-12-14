import { useState } from "react";
import { ChatInputRequest } from "@dreamlake/uikit";

export function ChatInputRequestStatesSpec() {
  const [answered, setAnswered] = useState(false);
  return (
    <div className="space-y-3">
      <ChatInputRequest
        request={{
          kind: "input",
          requestId: "preview:branch",
          title: "Which branch contains the fix?",
          status: answered ? "answered" : "continued",
          input: { kind: "text" },
        }}
        error={
          answered
            ? undefined
            : "The last answer could not be confirmed. You can try again."
        }
        onAnswer={() => setAnswered(true)}
      />
      <ChatInputRequest
        request={{
          kind: "input",
          requestId: "preview:trace",
          title: "Which browser trace should I inspect?",
          status: "failed",
          input: { kind: "text" },
        }}
        readOnly
      />
    </div>
  );
}
