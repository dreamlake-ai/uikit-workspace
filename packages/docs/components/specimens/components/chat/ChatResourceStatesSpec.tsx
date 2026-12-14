import { ChatResource } from "@dreamlake/uikit";

export function ChatResourceStatesSpec() {
  return (
    <div className="w-full max-w-xl">
      <ChatResource
        title="Result viewer"
        kind="Reference"
        href="/components/chat/chat-output/"
        description="Open the ChatOutput reference."
      />
      <ChatResource
        title="Browser trace"
        kind="File"
        description="This saved review has no accessible trace."
      />
    </div>
  );
}
