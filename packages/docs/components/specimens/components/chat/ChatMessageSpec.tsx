import { ChatMessage } from "@dreamlake/uikit";

export function ChatMessageSpec() {
  return (
    <ChatMessage
      role="assistant"
      source={
        "**PR #42** is open.\n\n- 18 unit tests passed.\n- The integration report expired."
      }
      sender="PR reviewer"
      timestamp="10:42 AM"
      dateTime="2026-12-11T10:42:00Z"
      status="Complete"
    />
  );
}
