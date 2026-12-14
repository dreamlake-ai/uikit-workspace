import { ChatOutput } from "@dreamlake/uikit";

export function ChatOutputStatesSpec() {
  return (
    <div className="w-full max-w-xl space-y-4">
      <ChatOutput
        title="Browser check"
        status="Interrupted"
        source={"Starting browser check…\nConnection closed."}
      />
      <ChatOutput title="Report availability">
        The integration report expired.
      </ChatOutput>
    </div>
  );
}
