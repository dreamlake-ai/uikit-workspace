import { ChatBubble, ChatReply } from "@dreamlake/uikit/chat";

export function ChatBubbleSpec() {
  return (
    <div className="grid max-w-xl gap-2">
      <ChatBubble sender="You" timestamp="10:42" source="Check PR #42." />
      <ChatReply sender="PR reviewer" source="The unit tests passed." />
      <ChatBubble
        sender="You"
        format="markdown"
        source="Use :memo[release-checklist] for the follow-up."
      />
      <ChatBubble
        sender="You"
        source={[
          "Check these files:",
          ...Array.from({ length: 18 }, (_, i) => "Report " + (i + 1)),
        ].join("\n")}
      />
    </div>
  );
}
