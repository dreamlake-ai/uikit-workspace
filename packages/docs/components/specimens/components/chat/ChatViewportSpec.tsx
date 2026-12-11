import { useLayoutEffect, useRef, useState } from "react";
import {
  Button,
  ChatMessage,
  ChatPanel,
  ChatPanelHeader,
  ChatTranscript,
  useChatScroll,
} from "@dreamlake/uikit";

const checks = Array.from({ length: 18 }, (_, index) => ({
  id: index + 1,
  label: `Check ${index + 1} passed.`,
}));
export function ChatViewportSpec() {
  const [start, setStart] = useState(10);
  const scroll = useChatScroll({ sessionKey: "build-42" });
  const restore = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => {
    restore.current?.();
    restore.current = undefined;
  }, [start]);
  function earlier() {
    const node = scroll.container.current;
    const row =
      node &&
      Array.from(node.querySelectorAll<HTMLElement>("[data-chat-anchor]")).find(
        (item) =>
          item.getBoundingClientRect().bottom >
          node.getBoundingClientRect().top,
      );
    restore.current = scroll.preserveAnchor(row ?? null);
    setStart(Math.max(0, start - 5));
  }
  return (
    <div className="h-72 w-full max-w-lg">
      <ChatPanel
        scrollOwner="content"
        header={
          <ChatPanelHeader
            title="Build 42"
            actions={
              <Button
                type="button"
                size="sm"
                disabled={start === 0}
                onClick={earlier}
              >
                Load earlier checks
              </Button>
            }
          />
        }
      >
        <ChatTranscript
          ref={scroll.container}
          tabIndex={0}
          label="Recorded checks"
          className="min-h-0 flex-1 overflow-y-auto px-3"
        >
          {checks.slice(start).map((item) => (
            <ChatMessage
              key={item.id}
              role="tool"
              data-chat-anchor={item.id}
              className="py-2"
            >
              {item.label}
            </ChatMessage>
          ))}
        </ChatTranscript>
      </ChatPanel>
    </div>
  );
}
