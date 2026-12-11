import { useState } from "react";
import { Mic, Paperclip } from "lucide-react";
import {
  ChatAttachment,
  ChatComposer,
  ChatComposerChoice,
  ChatPanelAction,
  ChatQuote,
} from "@dreamlake/uikit";

export function ChatComposerSpec() {
  const [draft, setDraft] = useState("Summarize the failing browser job.");
  const [quote, setQuote] = useState(true);
  const [mode, setMode] = useState("default");
  return (
    <ChatComposer
      value={draft}
      onValueChange={setDraft}
      context="@release"
      placeholder="Write a message…"
      toolbar={
        <>
          <ChatPanelAction
            label="Attach a file"
            icon={<Paperclip size={14} />}
            disabled
          />
          <ChatPanelAction
            label="Voice input"
            icon={<Mic size={14} />}
            disabled
          />
          <ChatComposerChoice
            label="Model"
            value={mode}
            options={[
              { value: "default", label: "Default" },
              { value: "fast", label: "Fast" },
            ]}
            onValueChange={setMode}
          />
        </>
      }
      attachments={
        <>
          <ChatAttachment label="Browser test report" kind="Artifact">
            Two browser checks passed in build 301.
          </ChatAttachment>
          {quote && (
            <ChatQuote
              title="Release notes"
              lines={[8, 10]}
              onRemove={() => setQuote(false)}
            />
          )}
        </>
      }
    />
  );
}
