import {
  useImperativeHandle,
  useMemo,
  type ReactNode,
  type Ref,
  type UIEventHandler,
} from "react";
import { VirtualListFlow } from "../VirtualListFlow";
import { useChatScroll, type ChatScrollOptions } from "./ChatViewport";

export interface ChatPanelTranscriptOptions<Item> {
  /** All rows the host has loaded, oldest first. */
  items: readonly Item[];
  getKey: (item: Item, index: number) => string | number;
  renderItem: (item: Item, index: number) => ReactNode;
  label?: string;
  estimatedItemHeight?: number;
}

interface Props<Item> extends ChatScrollOptions {
  transcript: ChatPanelTranscriptOptions<Item>;
  scrollRef?: Ref<HTMLDivElement>;
  onBodyScroll?: UIEventHandler<HTMLDivElement>;
}

export function ChatPanelTranscript<Item>({
  transcript,
  sessionKey,
  followOutput,
  bottomThreshold,
  scrollRef,
  onBodyScroll,
}: Props<Item>) {
  const {
    items,
    getKey,
    renderItem,
    label = "Conversation",
    estimatedItemHeight = 64,
  } = transcript;
  const scroll = useChatScroll({ sessionKey, followOutput, bottomThreshold });
  useImperativeHandle(scrollRef, () => scroll.container.current!, [
    scroll.container,
  ]);
  // VirtualListFlow accepts a mutable array. Keep the host's loaded records read-only.
  const rows = useMemo(() => Array.from(items), [items]);
  return (
    <VirtualListFlow
      ref={scroll.container}
      role="log"
      aria-label={label}
      aria-live="off"
      tabIndex={0}
      data-chat-panel-body=""
      data-chat-viewport=""
      className="min-h-0 min-w-0 flex-1 overscroll-contain text-uikit-ink [overflow-wrap:anywhere]"
      items={rows}
      itemHeight="dynamic"
      estimatedItemHeight={estimatedItemHeight}
      getItemKey={getKey}
      onRangeChange={scroll.follow}
      onScrollCapture={
        onBodyScroll &&
        ((event) => {
          if (event.target === event.currentTarget) onBodyScroll(event);
        })
      }
    >
      {renderItem}
    </VirtualListFlow>
  );
}
