import { ChatMessage } from "@dreamlake/uikit";

export function ChatMessageRichRequestSpec() {
  return (
    <ChatMessage
      role="user"
      sender="Morgan"
      source={
        "Compare these reports.\n\n- Unit tests · 18 passed\n- Browser tests · 1 failed"
      }
    >
      <div className="@container">
        <p>Compare these reports.</p>
        <ul className="mt-2 grid gap-1 @min-[18rem]:grid-cols-2">
          <li>Unit tests · 18 passed</li>
          <li>Browser tests · 1 failed</li>
        </ul>
      </div>
    </ChatMessage>
  );
}
