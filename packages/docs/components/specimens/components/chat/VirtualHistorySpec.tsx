import { useState } from "react";
import {
  Button,
  ChatComposer,
  ChatMessage,
  ChatPanel,
  ChatPanelHeader,
  ChatTranscript,
  VirtualListFlow,
  useChatScroll,
} from "@dreamlake/uikit";

const checks = ["TypeScript", "Formatting", "Unit tests", "Browser tests"];
const runs = Array.from({ length: 104 }, (_, index) => ({
  id: String(index),
  label: checks[index % checks.length],
  build: Math.floor(index / checks.length) + 301,
}));

export function VirtualHistorySpec() {
  const [count, setCount] = useState(96);
  const scroll = useChatScroll({
    sessionKey: "saved-example",
    bottomThreshold: 24,
  });
  return (
    <ChatPanel
      aria-label="Archived build checks"
      className="mx-auto h-80 w-full max-w-xl"
      scrollOwner="content"
      header={
        <ChatPanelHeader
          title="Build checks"
          actions={
            <Button
              type="button"
              size="sm"
              variant="action"
              disabled={count === runs.length}
              onClick={() =>
                setCount((current) => Math.min(current + 4, runs.length))
              }
            >
              Read next saved page
            </Button>
          }
        />
      }
      composer={<ChatComposer readOnly />}
    >
      <ChatTranscript label="Archived checks" className="min-h-0 flex-1">
        <VirtualListFlow
          ref={scroll.container}
          onScroll={scroll.onScroll}
          onRangeChange={scroll.follow}
          items={runs.slice(0, count)}
          itemHeight="dynamic"
          estimatedItemHeight={64}
          height="100%"
          getItemKey={(run) => run.id}
        >
          {(run) => (
            <ChatMessage
              appearance="conversation"
              role="assistant"
              sender={run.label}
              className="px-3 py-2"
              data-chat-anchor={run.id}
            >
              Build #{run.build} passed this check.
            </ChatMessage>
          )}
        </VirtualListFlow>
      </ChatTranscript>
    </ChatPanel>
  );
}
