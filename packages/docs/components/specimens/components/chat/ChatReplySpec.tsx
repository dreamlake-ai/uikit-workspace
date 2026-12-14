import { useState } from "react";
import { ChatReply } from "@dreamlake/uikit/chat";
export function ChatReplySpec() {
  const [quoted, setQuoted] = useState(false);
  return (
    <div className="grid max-w-xl gap-2">
      <ChatReply
        sender="Test reviewer"
        timestamp="10:43"
        status="Complete"
        blocks={[
          {
            id: "text",
            kind: "markdown",
            text: "**18 unit tests passed.** Hold the merge until sign-in passes.\n\nSee :memo[release-checklist].\n\n::artifact[release/test-report]",
          },
          {
            id: "trace",
            kind: "result",
            title: "Browser trace",
            text: "The integration run stopped at sign-in.",
            source: "step 3 · sign-in timed out",
          },
        ]}
        onReply={() => setQuoted(true)}
      />
      {quoted && (
        <p role="status" className="text-uikit-12 text-uikit-muted">
          Reply selected for the draft.
        </p>
      )}
      <ChatReply
        readOnly
        sender="Saved reviewer"
        source="The reviewer cancelled the retry. The browser check is still unresolved."
      />
    </div>
  );
}
