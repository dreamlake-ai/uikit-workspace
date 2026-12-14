import { useState } from "react";
import { Eye, ShieldAlert } from "lucide-react";
import {
  AgentChatToolbar,
  ChatComposer,
  ChatComposerChoice,
  ChatMessage,
  ChatPanel,
  agentChatToolbarButtonClass,
} from "@dreamlake/uikit";

export function ChatComposerChoiceSpec({
  compact = true,
}: {
  compact?: boolean;
}) {
  const [value, setValue] = useState("read-only");
  const full = value === "full";
  const Icon = full ? ShieldAlert : Eye;
  const choice = (
    <ChatComposerChoice
      label="Permission level"
      compact={compact}
      icon={<Icon size={13} strokeWidth={full ? 2.5 : 2} aria-hidden />}
      triggerClassName={
        compact
          ? agentChatToolbarButtonClass(full)
          : "rounded border border-uikit-faint bg-uikit-bg px-3 py-2 text-uikit-12"
      }
      triggerLabel={`${compact ? "Permissions" : "Built-in agent permissions"}: ${full ? "Full access" : "Read only"}`}
      value={value}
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
      footer="Applies to your next message. App authorizations, project grants and host permissions still apply."
      onValueChange={setValue}
    />
  );
  if (!compact)
    return (
      <section aria-label="Built-in agent preferences" className="min-h-72">
        <h3 className="mb-2 font-medium">Built-in agent</h3>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="m-0 min-w-40 flex-1 text-uikit-12">
            Permissions apply when you send your next message.
          </p>
          {choice}
        </div>
      </section>
    );
  return (
    <ChatPanel
      className="h-[23rem] w-full"
      followOutput={false}
      composer={
        <ChatComposer
          value=""
          context="@release"
          toolbar={
            <AgentChatToolbar namespace="release">{choice}</AgentChatToolbar>
          }
        />
      }
    >
      <ChatMessage
        role="assistant"
        sender="Assistant"
        source="I can read the report with the current permission level."
      />
    </ChatPanel>
  );
}
