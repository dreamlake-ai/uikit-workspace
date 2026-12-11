import { ChatOutput } from "@dreamlake/uikit";

export function ChatOutputSpec() {
  return (
    <ChatOutput
      title="Unit tests"
      status="Complete"
      sourceLabel="JSON"
      source={'{"passed":31,"failed":0}'}
    >
      <p>All 31 unit tests passed.</p>
    </ChatOutput>
  );
}
