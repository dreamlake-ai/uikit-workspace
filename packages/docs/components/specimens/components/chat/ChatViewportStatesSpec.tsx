import { ChatMessage, ChatTranscript, ChatViewport } from "@dreamlake/uikit";

const excerpts = [
  "What happened in build 301?",
  "Unit tests passed.",
  "The browser check timed out.",
  "The saved report ended there.",
];
export function ChatViewportStatesSpec() {
  return (
    <div className="flex h-36 w-full max-w-md flex-col">
      <ChatViewport
        role="region"
        aria-label="Read saved checks"
        tabIndex={0}
        sessionKey="saved-review"
        followOutput={false}
      >
        <ChatTranscript label="Saved excerpts">
          {excerpts.map((text, index) => (
            <ChatMessage
              key={text}
              role={index === 0 ? "user" : "assistant"}
              source={text}
              readOnly
            />
          ))}
        </ChatTranscript>
      </ChatViewport>
    </div>
  );
}
