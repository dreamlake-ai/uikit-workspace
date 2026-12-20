import { useState } from "react";
import { ChatBubble } from "@dreamlake/uikit/chat";

const releaseRequest = [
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
].join("\n");

export function ChatBubbleSpec() {
  const [sent, setSent] = useState(false);
  const [reply, setReply] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-xl gap-3">
      <p className="text-uikit-12 text-uikit-muted">
        Hover or focus a message action for a one-second hint.
      </p>
      <ChatBubble
        sender="You"
        timestamp="10:41"
        source="Can we merge PR #42?"
      />
      <ChatBubble
        sender="You"
        timestamp="10:42"
        references={{
          ":memo[release-checklist]": {
            title: "Release checklist",
            href: "/chat/chat-reply/#release-checklist",
          },
        }}
        format="markdown"
        toggleFormat
        source={
          "Compare **PR #42** with :memo[release-checklist].\n\n- Confirm the `unit` suite passed.\n- Identify the first browser failure."
        }
        attachments={
          <>
            <ChatBubble.Attachment kind="CSV" label="unit-tests.csv">
              <pre className="m-0 whitespace-pre-wrap font-uikit-mono text-uikit-11">
                {
                  "suite,passed,failed,seconds\nauth,8,0,14\nsession,6,0,10\nredirect,4,0,8"
                }
              </pre>
            </ChatBubble.Attachment>
            <ChatBubble.Attachment kind="Log" label="browser.log">
              <pre className="m-0 whitespace-pre-wrap font-uikit-mono text-uikit-11">
                {
                  "10:40:02 GET /callback → 302\n10:40:32 Timeout waiting for /dashboard"
                }
              </pre>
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
        format="markdown"
        source="First column | Second column"
      >
        <div className="grid w-full grid-cols-2 gap-3">
          <p>First column</p>
          <p>Second column</p>
        </div>
      </ChatBubble>
      <ChatBubble sender="You" source={releaseRequest}>
        <span className="whitespace-pre-wrap">{releaseRequest}</span>
      </ChatBubble>
    </div>
  );
}
