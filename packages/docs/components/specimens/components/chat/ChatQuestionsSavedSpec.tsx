import { ChatQuestions } from "@dreamlake/uikit/chat";

export function ChatQuestionsSavedSpec() {
  return (
    <ChatQuestions
      scope={{
        sourceId: "local-review",
        sessionId: "release",
        turnId: "pr-42",
      }}
      questions={[
        {
          request: {
            kind: "input",
            requestId: "browser-log",
            title:
              "Which browser log should I inspect for the sign-in timeout?",
            status: "failed",
            input: {
              kind: "choice",
              choices: [
                { id: "chromium", label: "Chromium on Linux" },
                { id: "firefox", label: "Firefox on macOS" },
              ],
            },
          },
        },
      ]}
    />
  );
}
