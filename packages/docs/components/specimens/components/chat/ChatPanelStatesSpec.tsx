import { useState } from "react";
import {
  ChatComposer,
  ChatHistory,
  ChatMessage,
  ChatPanel,
  ChatPanelAction,
  ChatPanelHeader,
} from "@dreamlake/uikit";
import { History } from "lucide-react";

export function ChatPanelStatesSpec() {
  const [history, setHistory] = useState(false);
  const [draft, setDraft] = useState("Which check failed?");
  return (
    <ChatPanel
      aria-label="Release conversation"
      appearance="embedded"
      className="h-80 w-full max-w-xl"
      view={history ? "history" : "conversation"}
      composerInHistory
      header={
        <ChatPanelHeader
          title="Release checks"
          actions={
            <ChatPanelAction
              label="Browse release history"
              icon={<History size={14} />}
              aria-expanded={history}
              onClick={() => setHistory(!history)}
            />
          }
        />
      }
      history={
        <ChatHistory
          label="Release history"
          selectedId="build"
          groups={[
            {
              id: "recent",
              label: "Recent",
              items: [{ id: "build", title: "Build 301" }],
            },
          ]}
          onBack={() => setHistory(false)}
          onSelect={() => setHistory(false)}
        />
      }
      composer={<ChatComposer value={draft} onValueChange={setDraft} />}
    >
      <ChatMessage
        role="assistant"
        sender="Assistant"
        source="Build 301 has one failed browser check."
      />
    </ChatPanel>
  );
}
