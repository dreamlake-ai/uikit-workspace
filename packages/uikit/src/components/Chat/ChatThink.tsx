import type { ComponentProps } from "react";
import { ReasoningBlock } from "./ReasoningBlock";

export interface ChatSharedSummary {
  text: string;
  status: "streaming" | "complete" | "interrupted";
  redacted?: boolean;
  truncated?: boolean;
}

export interface ChatThinkProps extends Omit<
  ComponentProps<"div">,
  "children"
> {
  record: ChatSharedSummary;
  expanded?: boolean;
}

/** Display only the summary text the source released for this viewer. */
export function ChatThink({
  record,
  expanded = false,
  ...props
}: ChatThinkProps) {
  const unavailable = record.truncated
    ? "No complete summary was available before the display limit."
    : record.redacted
      ? "The provider withheld its summary."
      : record.status === "streaming"
        ? "Waiting for a shared summary."
        : record.status === "interrupted"
          ? "No summary arrived before the stream stopped."
          : "The provider did not share a summary for this turn.";
  // The provider may end a step with blank lines and begin the next one with more.
  // Keep single line breaks literal and use one small gap per paragraph.
  const paragraphs = record.text.trim().split(/(\r?\n(?:[ \t]*\r?\n)+)/);
  return (
    <ReasoningBlock
      {...props}
      summary={record.status === "streaming" ? "Thinking…" : "Thinking"}
      alwaysOpen={expanded}
      detailLabel="Provider summary"
      status={
        record.status === "interrupted" ? "Summary interrupted" : undefined
      }
      note={
        (record.redacted && record.text) || record.truncated ? (
          <>
            {record.redacted && record.text && (
              <p>The provider withheld part of this summary.</p>
            )}
            {record.truncated && (
              <p>Display limit reached. The agent can continue working.</p>
            )}
          </>
        ) : undefined
      }
    >
      {paragraphs.length === 1
        ? paragraphs[0] || unavailable
        : paragraphs.map((paragraph, index) => (
            <span
              key={index}
              className={index % 2 ? "block h-1.5 whitespace-normal" : "block"}
            >
              {paragraph}
            </span>
          ))}
    </ReasoningBlock>
  );
}
