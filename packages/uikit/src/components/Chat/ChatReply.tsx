import { Fragment, type ReactNode } from "react";
import { ChatMessage, type ChatMessageProps } from "./ChatMessage";
import { ChatContent } from "./ChatContent";
import { ChatResource } from "./ChatResource";
import { ChatPlayback, type ChatPlaybackProps } from "./ChatPlayback";
import { ChatOutput } from "./ChatOutput";

export type ChatReplyBlock =
  | { id: string; kind: "text" | "markdown"; text: string }
  | {
      id: string;
      kind: "resource";
      title: string;
      description?: string;
      href?: string;
    }
  | {
      id: string;
      kind: "result";
      title: string;
      text: string;
      source?: string;
    };

export interface ChatReplyProps extends Omit<
  ChatMessageProps,
  "role" | "appearance"
> {
  role?: "assistant" | "tool" | "system";
  playback?: ChatPlaybackProps;
  blocks?: readonly ChatReplyBlock[];
}

/** Render one authorized reply. Preserve block order and copy its original source. */
export function ChatReply({
  role = "assistant",
  source,
  blocks,
  children,
  readOnly,
  actions,
  playback,
  renderDirective,
  ...props
}: ChatReplyProps) {
  function renderBlock(block: ChatReplyBlock): ReactNode {
    switch (block.kind) {
      case "text":
        return <p className="my-1 whitespace-pre-wrap">{block.text}</p>;
      case "markdown":
        return (
          <ChatContent
            text={block.text}
            references={props.references}
            mode={!readOnly && renderDirective ? "live" : "read-only"}
            renderDirective={renderDirective}
          />
        );
      case "resource":
        return (
          <ChatResource
            title={block.title}
            description={block.description}
            href={block.href}
          />
        );
      case "result":
        return (
          <ChatOutput
            title={block.title}
            source={
              block.source?.trim() && block.source !== block.text
                ? block.source
                : undefined
            }
          >
            {block.text}
          </ChatOutput>
        );
    }
  }
  const copyText =
    source ??
    blocks
      ?.map((block) => (block.kind === "resource" ? block.title : block.text))
      .join("\n\n");
  const footerActions =
    !readOnly && (actions || playback) ? (
      <>
        {actions}
        {playback && <ChatPlayback {...playback} />}
      </>
    ) : undefined;
  return (
    <ChatMessage
      {...props}
      role={role}
      source={copyText}
      actions={footerActions}
      appearance="conversation"
      readOnly={readOnly}
      renderDirective={renderDirective}
    >
      {children ??
        (blocks?.length
          ? blocks.map((block) => (
              <Fragment key={block.id}>{renderBlock(block)}</Fragment>
            ))
          : undefined)}
    </ChatMessage>
  );
}
