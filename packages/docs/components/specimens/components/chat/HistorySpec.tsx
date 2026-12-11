import { useState } from "react";
import { History } from "lucide-react";
import {
  ChatComposer,
  ChatHistory,
  ChatMessage,
  ChatPanel,
  ChatPanelAction,
  ChatPanelHeader,
  ChatTranscript,
} from "@dreamlake/uikit";

const threads = [
  {
    id: "release",
    title: "PR and test review",
    description: "All 18 unit tests passed.",
    status: "Complete",
  },
  {
    id: "mobile",
    title: "Mobile history follow-up",
    description: "Two tablet checks are still running.",
    status: "Running",
    running: true,
  },
  {
    id: "notes",
    title: "Release notes",
    description: "Drafted the release summary.",
    status: "Complete",
  },
];

export function HistorySpec() {
  const [history, setHistory] = useState(true);
  const [thread, setThread] = useState(threads[0]);
  return (
    <ChatPanel
      aria-label="Recent conversations"
      className="mx-auto h-80 w-full max-w-xl"
      view={history ? "history" : "conversation"}
      header={
        <ChatPanelHeader
          title={thread.title}
          actions={
            <ChatPanelAction
              label="Recent conversations"
              icon={<History size={15} />}
              onClick={() => setHistory(!history)}
            />
          }
        />
      }
      history={
        <ChatHistory
          groups={[
            { id: "today", label: "Today", items: threads.slice(0, 2) },
            { id: "earlier", label: "Earlier", items: threads.slice(2) },
          ]}
          selectedId={thread.id}
          onSelect={(id) => {
            const selected = threads.find((t) => t.id === id);
            if (selected) {
              setThread(selected);
              setHistory(false);
            }
          }}
          onBack={() => setHistory(false)}
        />
      }
      composer={<ChatComposer readOnly />}
    >
      <ChatTranscript>
        <ChatMessage
          appearance="conversation"
          role="assistant"
          label="Release reviewer"
        >
          {thread.description}
        </ChatMessage>
      </ChatTranscript>
    </ChatPanel>
  );
}
