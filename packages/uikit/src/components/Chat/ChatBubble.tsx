import { ChatMessage, type ChatMessageProps } from "./ChatMessage";

export type ChatBubbleProps = Omit<
  ChatMessageProps,
  "role" | "appearance" | "onSpeak" | "speaking"
>;

/** A human-authored message, including its original text for Copy. */
export function ChatBubble({ readOnly, actions, ...props }: ChatBubbleProps) {
  return (
    <ChatMessage
      {...props}
      readOnly={readOnly}
      actions={readOnly ? undefined : actions}
      appearance="conversation"
      role="user"
    />
  );
}
