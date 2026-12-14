import { ChatEmpty, ChatPanel, ChatComposer } from "@dreamlake/uikit";

export function ChatEmptyStatesSpec() {
  return (
    <ChatPanel
      aria-label="Empty saved conversation"
      appearance="embedded"
      className="h-44 w-full max-w-xl"
      composer={<ChatComposer />}
    >
      <ChatEmpty
        title="No saved messages"
        description="This conversation has no recorded turns."
      />
    </ChatPanel>
  );
}
