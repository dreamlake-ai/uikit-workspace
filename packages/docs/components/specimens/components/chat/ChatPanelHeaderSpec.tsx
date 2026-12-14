import { useState } from "react";
import { History, Plus, X } from "lucide-react";
import { ChatPanelAction, ChatPanelHeader } from "@dreamlake/uikit";

export function ChatPanelHeaderSpec() {
  const [tabs, setTabs] = useState(["PR review", "Test results"]);
  const [draft, setDraft] = useState(true);
  const [tab, setTab] = useState("PR review");
  const leading = (
    <>
      <ChatPanelAction
        label="Conversation history"
        icon={<History size={15} />}
        disabled
      />
      <ChatPanelAction
        label="New conversation"
        icon={<Plus size={15} />}
        disabled
      />
    </>
  );
  return (
    <div className="grid w-full gap-3">
      <ChatPanelHeader
        aria-label="Fresh conversation"
        title={draft ? "Draft" : "New conversation"}
        titleAction={
          draft && (
            <ChatPanelAction
              label="Close draft"
              icon={<X size={12} />}
              onClick={() => setDraft(false)}
            />
          )
        }
        leading={leading}
      />
      <ChatPanelHeader
        aria-label="Open conversations header"
        leading={leading}
        tabs={
          tabs.length
            ? {
                tabs: tabs.map((value) => ({
                  value,
                  label: value,
                  title: value,
                  closable: true,
                })),
                value: tab,
                onValueChange: setTab,
                onClose(value) {
                  const next = tabs.filter((id) => id !== value);
                  setTabs(next);
                  if (tab === value) setTab(next[0] ?? "");
                },
              }
            : undefined
        }
        title="New conversation"
        actions={
          <ChatPanelAction
            label="Close agent chat"
            icon={<X size={15} />}
            disabled
          />
        }
      />
    </div>
  );
}
