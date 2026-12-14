import { ChatBubble, ChatPanel, ChatReply } from "@dreamlake/uikit/chat";

const messages = [
  { id: "ask", user: true, text: "Why did the sign-in check fail on PR #42?" },
  {
    id: "trace",
    user: false,
    text: "Build 421 reached the callback, then waited 30 seconds for the dashboard. The browser was back on the login page.",
  },
  {
    id: "compare",
    user: true,
    text: "What changed since the last passing build?",
  },
  {
    id: "cookie",
    user: false,
    text: "The session cookie was scoped to `/auth`. The dashboard never received it. Build 420 used `/`.",
  },
  { id: "rerun", user: true, text: "Did the cookie fix pass on build 422?" },
  {
    id: "decision",
    user: false,
    text: "**Yes. Sign-in passed in 1.8 seconds.** All 18 unit tests also passed. PR #42 is ready for review.",
  },
];

export function VirtualHistorySpec() {
  return (
    <ChatPanel
      aria-label="Saved sign-in investigation"
      heading={{
        title: "PR #42 · Sign-in failure",
        actions: (
          <span className="me-3 text-uikit-11 text-uikit-muted">
            Saved · Read only
          </span>
        ),
      }}
      className="mx-auto h-[23rem] w-full max-w-xl"
      sessionKey="release:42"
      followOutput={false}
      transcript={{
        label: "Sign-in investigation",
        items: messages,
        getKey: (row) => row.id,
        renderItem: (row) =>
          row.user ? (
            <ChatBubble
              readOnly
              className="px-[25px]"
              sender="You"
              source={row.text}
            />
          ) : (
            <ChatReply
              readOnly
              className="px-[25px]"
              sender="Release reviewer"
              source={row.text}
            />
          ),
      }}
    />
  );
}
