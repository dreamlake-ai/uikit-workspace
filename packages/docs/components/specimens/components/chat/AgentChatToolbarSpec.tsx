import { useState } from "react";
import { BookOpenText, Command, Eye, Mic, ShieldAlert } from "lucide-react";
import {
  AgentChatToolbar,
  ChatComposer,
  ChatComposerChoice,
  ChatMessage,
  ChatPanel,
  agentChatToolbarButtonClass,
} from "@dreamlake/uikit";

export function AgentChatToolbarSpec() {
  const [permission, setPermission] = useState("read-only");
  const full = permission === "full";
  return (
    <ChatPanel
      aria-label="Composer permissions example"
      followOutput={false}
      className="h-[23rem] w-full"
      composer={
        <ChatComposer
          value=""
          context="@release"
          placeholder="Write a message…"
          toolbar={
            <AgentChatToolbar namespace="release">
              <button
                type="button"
                className={agentChatToolbarButtonClass()}
                aria-label="Open in-chat slash commands"
                disabled
              >
                <Command size={13} />
              </button>
              <button
                type="button"
                className={agentChatToolbarButtonClass()}
                aria-label="Agent instructions"
                disabled
              >
                <BookOpenText size={13} />
              </button>
              <ChatComposerChoice
                compact
                label="Permission level"
                value={permission}
                icon={full ? <ShieldAlert size={13} /> : <Eye size={13} />}
                triggerLabel={`Permissions: ${full ? "Full access" : "Read only"}`}
                triggerClassName={agentChatToolbarButtonClass(full)}
                options={[
                  {
                    value: "read-only",
                    label: "Read only",
                    icon: <Eye size={15} />,
                    description:
                      "Read DreamLake resources and connected accounts. Draft replies in this chat.",
                  },
                  {
                    value: "full",
                    label: "Full access",
                    icon: <ShieldAlert size={15} />,
                    description:
                      "Allow changes, commands on authorized hosts, and actions in connected accounts.",
                  },
                ]}
                footer="Applies to your next message. App authorizations, project grants and host permissions still apply."
                onValueChange={setPermission}
              />
              <button
                type="button"
                className={agentChatToolbarButtonClass()}
                aria-label="Voice input"
                disabled
              >
                <Mic size={13} />
              </button>
            </AgentChatToolbar>
          }
        />
      }
    >
      <ChatMessage
        role="assistant"
        source="The unit test report is ready."
        sender="Assistant"
      />
    </ChatPanel>
  );
}
