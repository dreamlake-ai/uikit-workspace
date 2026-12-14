import { ChatMessage, ChatTranscript } from "@dreamlake/uikit";

export function ChatTranscriptStatesSpec() {
  return (
    <ChatTranscript label="Archived build conversation" role="region">
      <ChatMessage
        role="user"
        sender="You"
        source="Did the browser check finish?"
        readOnly
      />
      <ChatMessage
        role="assistant"
        sender="Assistant"
        source="The recorded output ends after the browser started."
        readOnly
      />
      <p className="px-3 text-uikit-12 text-uikit-muted">
        The recording was interrupted.
      </p>
    </ChatTranscript>
  );
}
