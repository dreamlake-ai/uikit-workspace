import { useState } from "react";
import { Eye, ShieldAlert } from "lucide-react";
import {
  AgentChatToolbar,
  ChatComposer,
  ChatComposerChoice,
  agentChatToolbarButtonClass,
} from "@dreamlake/uikit";

export function AgentChatToolbarSpec() {
  const [permission, setPermission] = useState("read-only");
  const fullAccess = permission === "full";
  const Icon = fullAccess ? ShieldAlert : Eye;
  const label = `Permissions: ${fullAccess ? "Full access" : "Read only"}`;
  return (
    <ChatComposer
      value=""
      context="@release"
      placeholder="Write a message…"
      toolbar={
        <AgentChatToolbar namespace="release">
          <ChatComposerChoice
            label="Permission level"
            compact
            icon={
              <Icon size={13} strokeWidth={fullAccess ? 2.5 : 2} aria-hidden />
            }
            triggerLabel={label}
            triggerTitle={label}
            triggerClassName={agentChatToolbarButtonClass(fullAccess)}
            value={permission}
            onValueChange={setPermission}
            options={[
              {
                value: "read-only",
                label: "Read only",
                icon: <Eye size={15} aria-hidden />,
                description:
                  "Read DreamLake resources and connected accounts. Draft replies in this chat.",
              },
              {
                value: "full",
                label: "Full access",
                icon: <ShieldAlert size={15} aria-hidden />,
                description:
                  "Allow changes, commands on authorized hosts, and actions in connected accounts.",
              },
            ]}
          />
        </AgentChatToolbar>
      }
    />
  );
}
