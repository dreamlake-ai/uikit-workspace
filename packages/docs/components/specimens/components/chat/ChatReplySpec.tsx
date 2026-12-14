import { ChatReply } from "@dreamlake/uikit/chat";

// Only expose links the viewer is authorized to follow.
const references = {
  ":memo[release-checklist]": {
    title: "Release checklist",
    href: "/components/chat/chat-reply/#release-checklist",
  },
  ":artifact[release/sign-in]": {
    title: "Sign-in trace",
    href: "/components/chat/chat-reply/#sign-in-trace",
  },
};

export function ChatReplySpec() {
  return (
    <ChatReply
      sender="Release reviewer"
      references={references}
      source={
        "**Hold PR #42.** All 18 unit tests passed, but sign-in stalled for 30 seconds after the redirect.\n\nThe :memo[release-checklist] requires a passing browser run. Inspect :artifact[release/sign-in] before rerunning."
      }
    />
  );
}
