import { ChatQuestions } from "@dreamlake/uikit/chat";

export function ChatQuestionsSavedSpec() {
  return (
    <ChatQuestions
      scope={{
        sourceId: "local-review",
        sessionId: "release",
        turnId: "pr-19",
      }}
      questions={[
        {
          request: {
            kind: "input",
            requestId: "browser-log",
            title: "Which browser log should I use?",
            status: "failed",
            input: {
              kind: "choice",
              choices: [
                { id: "chromium", label: "Chromium" },
                { id: "firefox", label: "Firefox" },
              ],
            },
          },
        },
      ]}
    />
  );
}
