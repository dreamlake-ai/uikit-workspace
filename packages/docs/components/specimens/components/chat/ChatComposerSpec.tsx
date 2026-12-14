import { useState } from "react";
import { Eye, Mic, Paperclip, ShieldAlert } from "lucide-react";
import {
  AgentChatToolbar,
  ChatAttachment,
  ChatComposer,
  ChatComposerChoice,
  ChatPanel,
  ChatMessage,
  ChatPanelAction,
  ChatQuote,
  agentChatToolbarButtonClass,
} from "@dreamlake/uikit";

export function ChatComposerSpec() {
  const [draft, setDraft] = useState("Summarize the failing browser job.");
  const [permission, setPermission] = useState("read-only");
  const [quote, setQuote] = useState(true);
  const fullAccess = permission === "full";
  const PermissionIcon = fullAccess ? ShieldAlert : Eye;
  return (
    <ChatPanel
      aria-label="Active review"
      appearance="embedded"
      className="h-[min(27rem,80svh)] w-full max-w-xl"
      followOutput={false}
      composer={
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
              <ChatComposerChoice
                label="Permission level"
                compact
                value={permission}
                icon={
                  <PermissionIcon
                    size={13}
                    strokeWidth={fullAccess ? 2.5 : 2}
                    aria-hidden
                  />
                }
                triggerClassName={agentChatToolbarButtonClass(fullAccess)}
                triggerLabel={
                  permission === "read-only"
                    ? "Permissions: Read only"
                    : "Permissions: Full access"
                }
                options={[
                  {
                    value: "read-only",
                    label: "Read only",
                    icon: <Eye size={15} aria-hidden />,
                  },
                  {
                    value: "full",
                    label: "Full access",
                    icon: <ShieldAlert size={15} aria-hidden />,
                  },
                ]}
                onValueChange={setPermission}
              />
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
      }
    >
      <ChatMessage
        role="assistant"
        sender="Assistant"
        source="The browser check timed out. Its report is attached to your follow-up."
      />
    </ChatPanel>
  );
}
