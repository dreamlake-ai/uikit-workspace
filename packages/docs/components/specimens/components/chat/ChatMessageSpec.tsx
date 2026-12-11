import { ChatMessage } from "@dreamlake/uikit";

export function ChatMessageSpec() {
  return (
    <ChatMessage role="assistant" label="PR reviewer">
      PR #42 is open.
    </ChatMessage>
  );
}
