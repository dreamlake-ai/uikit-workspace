import { useState } from "react";
import { ChatAttachment, ChatComposer } from "@dreamlake/uikit";

export function ChatAttachmentStatesSpec() {
  const [draft, setDraft] = useState("Compare these checks.");
  const [attached, setAttached] = useState(true);
  return (
    <ChatComposer
      value={draft}
      onValueChange={setDraft}
      attachments={
        <div className="flex min-w-0 flex-wrap items-start gap-1">
          {attached && (
            <ChatAttachment
              label="browser.log"
              kind="File"
              onRemove={() => setAttached(false)}
            >
              The last check timed out.
            </ChatAttachment>
          )}
          <ChatAttachment label="Build 301" kind="Page" readOnly />
        </div>
      }
    />
  );
}
