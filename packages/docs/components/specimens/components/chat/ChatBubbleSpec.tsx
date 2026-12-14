import { useState } from "react";
import { ChatBubble } from "@dreamlake/uikit/chat";

export function ChatBubbleSpec() {
  const [sent, setSent] = useState(false);
  const [reply, setReply] = useState(false);
  return (
    <div className="grid w-full max-w-xl gap-2">
      <ChatBubble
        sender="You"
        timestamp="10:41"
        source="Can we merge PR #42?"
      />
      <ChatBubble
        sender="You"
        timestamp="10:42"
        format="markdown"
        toggleFormat
        source={
          "Compare **PR #42** with :memo[release-checklist].\n\n- Confirm the `unit` suite passed.\n- Flag any missing browser checks."
        }
        attachments={
          <>
            <ChatBubble.Attachment kind="CSV" label="unit-tests.csv">
              18 passed · 0 failed · 32 s
            </ChatBubble.Attachment>
            <ChatBubble.Attachment kind="Log" label="browser.log">
              Sign-in timed out after 30 seconds.
            </ChatBubble.Attachment>
          </>
        }
        status={sent ? "Sent" : "Send failed"}
        actions={
          !sent && (
            <button
              type="button"
              className="px-1 text-uikit-12 text-uikit-ink hover:underline"
              onClick={() => setSent(true)}
            >
              Retry
            </button>
          )
        }
        onReply={sent ? () => setReply(true) : undefined}
      />
      {reply && (
        <p role="status" className="text-right text-uikit-12 text-uikit-muted">
          PR #42 added to the reply draft.
        </p>
      )}
      <ChatBubble
        sender="You"
        source={[
          "Include these details in the release Memo.",
          "",
          "Test coverage",
          "Unit suite and run time",
          "Browser and OS versions",
          "First failed step",
          "Link to the latest trace",
          "",
          "Release decision",
          "Blocking checks",
          "Who can rerun them",
          "Next review time",
          "Rollback owner",
          "Open questions for the reviewer",
        ].join("\n")}
      />
    </div>
  );
}
