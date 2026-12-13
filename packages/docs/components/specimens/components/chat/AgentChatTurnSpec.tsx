import { AgentChatTurn } from "@dreamlake/uikit";

export function AgentChatTurnSpec() {
  return (
    <AgentChatTurn
      request={{ sender: "You", source: "Did the integration check pass?" }}
      activity={{
        label: "Worked · 1 tool call · 1 failed",
        items: [
          {
            id: "report",
            kind: "tool",
            label: "Read integration report",
            status: "failed",
            detail: "The report expired before the check finished.",
          },
        ],
      }}
      answer={{
        sender: "Built-in Agent",
        source: "The integration result is unavailable.",
      }}
    />
  );
}
