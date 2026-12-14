import { useState } from "react";
import { CodeXml, Eye } from "lucide-react";
import {
  MessageAction,
  ChatMessage,
  type ChatMessageProps,
} from "./ChatMessage";
import { ChatAttachment } from "./ChatAttachment";

export interface ChatBubbleProps extends Omit<
  ChatMessageProps,
  "role" | "appearance" | "onSpeak" | "speaking"
> {
  /** Let the reader inspect the original punctuation or preview Markdown. */
  toggleFormat?: boolean;
}

/** A human-authored message, including its original text for Copy. */
export function ChatBubble({
  readOnly,
  actions,
  source,
  format = "text",
  toggleFormat,
  children,
  ...props
}: ChatBubbleProps) {
  const [switched, setSwitched] = useState<string>();
  const canSwitch = !readOnly && toggleFormat && source && children == null;
  const markdown =
    canSwitch && switched === source
      ? format !== "markdown"
      : format === "markdown";
  return (
    <ChatMessage
      {...props}
      source={source}
      format={markdown ? "markdown" : "text"}
      readOnly={readOnly}
      actions={
        readOnly ? undefined : canSwitch ? (
          <>
            <MessageAction
              label={markdown ? "View source" : "Preview Markdown"}
              onClick={() =>
                setSwitched(switched === source ? undefined : source)
              }
            >
              {markdown ? <CodeXml aria-hidden /> : <Eye aria-hidden />}
            </MessageAction>
            {actions}
          </>
        ) : (
          actions
        )
      }
      appearance="conversation"
      role="user"
    >
      {children}
    </ChatMessage>
  );
}

ChatBubble.Attachment = ChatAttachment;
