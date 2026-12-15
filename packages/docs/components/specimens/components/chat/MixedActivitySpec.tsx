import {
  ChatActivity,
  ChatThink,
  ChatReply,
  type ChatActivityItem,
} from "@dreamlake/uikit/chat";

const items: ChatActivityItem[] = [
  { id: "plan", kind: "summary", label: "Thinking", status: "complete" },
  {
    id: "units",
    kind: "tool",
    label: "Read unit report",
    status: "complete",
    detail: "Build 421 · 18 passed in 32 seconds.",
  },
  {
    id: "browser",
    kind: "tool",
    label: "Read browser report",
    status: "failed",
    detail:
      "The link to build 421 expired. A new sign-in run will produce a fresh report.",
  },
];

export function MixedActivitySpec() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-2 px-3">
      <ChatActivity
        items={items}
        renderSummary={() => (
          <ChatThink
            expanded
            record={{
              status: "complete",
              text: "I compared the unit and browser reports for the same commit.",
            }}
          />
        )}
      />
      <ChatReply
        className="px-0"
        sender="Release reviewer"
        source="**Wait to merge PR #42.** All 18 unit tests passed. Rerun sign-in to confirm the browser result."
      />
    </div>
  );
}
