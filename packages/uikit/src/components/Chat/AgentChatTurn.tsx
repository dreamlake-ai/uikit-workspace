import { isValidElement, type ReactElement, type ReactNode } from "react";
import {
  ActivityTimeline,
  type ActivityTimelineProps,
} from "./ActivityTimeline";
import { cn } from "../../lib/utils";
import { ChatMessage, type ChatMessageProps } from "./ChatMessage";

type TurnMessage = Omit<ChatMessageProps, "role"> | ReactElement;

export interface AgentChatTurnProps {
  request?: TurnMessage | null;
  activity?: ActivityTimelineProps | ReactElement | null;
  results?: ReactNode;
  answer?: TurnMessage | null;
}

function message(
  part: TurnMessage | null | undefined,
  role: "user" | "assistant",
) {
  if (!part || isValidElement(part)) return part;
  return (
    <ChatMessage {...part} className={cn("px-0", part.className)} role={role} />
  );
}

/** The Built-in Agent puts produced files above the answer and outside the work disclosure. */
export function AgentChatTurn({
  request,
  activity,
  results,
  answer,
}: AgentChatTurnProps) {
  return (
    <div
      data-chat-turn=""
      className="agent-transcript-segment flex min-w-0 shrink-0 flex-col gap-2"
    >
      {message(request, "user")}
      {activity &&
        (isValidElement(activity) ? (
          activity
        ) : (
          <ActivityTimeline {...activity} />
        ))}
      {(results != null || answer != null) && (
        <div
          className="agent-output flex min-w-0 flex-col gap-2"
          data-agent-output=""
        >
          {results != null && (
            <div
              className="agent-output-files grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,144px),1fr))] gap-3 empty:hidden [&>:not([data-agent-image-gallery])]:col-span-full [&>[data-agent-image-gallery]]:contents"
              data-agent-output-files=""
            >
              {results}
            </div>
          )}
          {message(answer, "assistant")}
        </div>
      )}
    </div>
  );
}
