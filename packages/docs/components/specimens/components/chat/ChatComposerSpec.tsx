import { useState } from "react";
import { Mic, Paperclip } from "lucide-react";
import {
  AgentChatToolbar,
  ChatAttachment,
  ChatComposer,
  ChatPanelAction,
  ChatQuote,
} from "@dreamlake/uikit";

import { ChatComposerChoiceSpec } from "./ChatComposerChoiceSpec";

export function ChatComposerSpec() {
  const [draft, setDraft] = useState("Summarize the failing browser job.");
  const [quote, setQuote] = useState(true);
  return (
    <ChatComposer
      value={draft}
      onValueChange={setDraft}
      context="@release"
      contextPlacement="gutter"
      placeholder="Write a message…"
      toolbar={
        <AgentChatToolbar namespace="release">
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
          <ChatComposerChoiceSpec />
        </AgentChatToolbar>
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
