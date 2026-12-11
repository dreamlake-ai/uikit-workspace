import { useState } from "react";
import { ChatComposer, ChatQuote } from "@dreamlake/uikit";

export function ChatQuoteSpec() {
  const [draft, setDraft] = useState("Who is reviewing these lines?");
  const [attached, setAttached] = useState(true);
  const [source, setSource] = useState(false);
  return (
    <div className="space-y-2">
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        attachments={
          attached && (
            <ChatQuote
              title="Release handoff"
              lines={[8, 10]}
              onOpen={() => setSource(!source)}
              onRemove={() => {
                setAttached(false);
                setSource(false);
              }}
            />
          )
        }
      />
      {source && (
        <blockquote className="border-l border-uikit-faint px-3 text-uikit-13">
          Web reviewer owns the browser checks. Include the log link in the
          handoff.
        </blockquote>
      )}
    </div>
  );
}
