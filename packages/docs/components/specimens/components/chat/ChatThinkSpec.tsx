import { ChatThink } from "@dreamlake/uikit/chat";
export function ChatThinkSpec() {
  return (
    <div className="grid max-w-xl gap-3">
      <ChatThink
        record={{
          text: "Comparing the test report with the checks recorded for PR #42.",
          status: "complete",
        }}
      />
      <ChatThink record={{ text: "", status: "streaming" }} />
      <ChatThink
        record={{
          text: "The unit report was available.",
          status: "interrupted",
          truncated: true,
        }}
      />
      <ChatThink record={{ text: "", status: "complete", redacted: true }} />
    </div>
  );
}
