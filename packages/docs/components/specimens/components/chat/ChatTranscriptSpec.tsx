import { AgentChatTurn, ChatTranscript } from "@dreamlake/uikit";

export function ChatTranscriptSpec() {
  return (
    <ChatTranscript label="Release review">
      <AgentChatTurn
        request={{ sender: "You", source: "Did the unit tests pass?" }}
        answer={{
          sender: "Assistant",
          source: "Yes. All 18 unit tests passed.",
        }}
      />
    </ChatTranscript>
  );
}
