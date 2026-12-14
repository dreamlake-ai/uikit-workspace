import { ChatThink } from "@dreamlake/uikit/chat";
export function ChatThinkSpec() {
  return (
    <div className="grid max-w-xl gap-3">
      <ChatThink
        record={{
          text: "The unit report covers PR #42, but the browser trace belongs to the previous build. I’ll check the run IDs before recommending a merge.",
          status: "complete",
        }}
      />
      <ChatThink record={{ text: "", status: "streaming" }} />
      <ChatThink
        record={{
          text: "I found the unit report. The browser run stopped before sign-in.",
          status: "interrupted",
          truncated: true,
        }}
      />
      <ChatThink record={{ text: "", status: "complete", redacted: true }} />
    </div>
  );
}
