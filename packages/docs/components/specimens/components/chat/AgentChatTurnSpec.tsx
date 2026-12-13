import { AgentChatTurn, ChatResource } from "@dreamlake/uikit";

export function AgentChatTurnSpec() {
  return (
    <AgentChatTurn
      request={{
        sender: "You",
        source: "Did the unit and integration checks pass?",
      }}
      activity={{
        label: "Worked · 2 tool calls · 1 failed",
        items: [
          {
            id: "units",
            kind: "tool",
            label: "Read unit results",
            status: "complete",
            detail: "18 tests passed.",
          },
          {
            id: "report",
            kind: "tool",
            label: "Read integration report",
            status: "failed",
            detail: "The report expired before the check finished.",
          },
        ],
      }}
      results={
        <ChatResource
          title="Unit test report"
          description="18 passed"
          collapsible
        >
          The run completed with 18 passes and no failures.
        </ChatResource>
      }
      answer={{
        sender: "Assistant",
        source:
          "All 18 unit tests passed. The integration result is unavailable.",
      }}
    />
  );
}
