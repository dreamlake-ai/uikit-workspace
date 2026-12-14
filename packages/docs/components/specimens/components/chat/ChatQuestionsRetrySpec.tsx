import { useEffect, useState } from "react";
import { ChatQuestions } from "@dreamlake/uikit/chat";

export function ChatQuestionsRetrySpec() {
  const [state, setState] = useState<"retry" | "submitting" | "answered">(
    "retry",
  );
  useEffect(() => {
    if (state !== "submitting") return;
    const timer = window.setTimeout(() => setState("answered"), 800);
    return () => window.clearTimeout(timer);
  }, [state]);
  return (
    <ChatQuestions
      scope={{
        sourceId: "local-review",
        sessionId: "release",
        turnId: "pr-42",
      }}
      questions={[
        {
          busy: state === "submitting",
          error:
            state === "retry"
              ? "The previous reply was not confirmed. Enter the branch and try again."
              : undefined,
          request: {
            kind: "input",
            requestId: "follow-up",
            title: "Which branch contains the session cookie fix?",
            status: state === "answered" ? "answered" : "continued",
            input: { kind: "text" },
          },
        },
      ]}
      onAnswer={() => setState("submitting")}
    />
  );
}
