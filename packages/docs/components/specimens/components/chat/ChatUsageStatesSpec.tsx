import { ChatMessage, ChatUsage } from "@dreamlake/uikit";

export function ChatUsageStatesSpec() {
  return (
    <div className="w-full max-w-xl">
      <ChatMessage
        role="assistant"
        source="The unit suite passed."
        sender="Assistant"
        readOnly
      />
      <ChatUsage summary="This conversation · 2 calls · Token counts unavailable" />
    </div>
  );
}
