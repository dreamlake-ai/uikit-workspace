import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/utils";

export function ChatTranscript({
  label = "Conversation",
  children,
  className,
  ...props
}: ComponentProps<"div"> & { label?: string }) {
  return (
    <div
      role="log"
      aria-live="off"
      aria-label={label}
      className={cn(
        "min-w-0 text-uikit-ink [overflow-wrap:anywhere]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface ChatMessageProps extends Omit<
  ComponentProps<"article">,
  "role"
> {
  role: "user" | "assistant" | "system" | "tool";
  label?: string;
  appearance?: "plain" | "conversation";
  attachments?: ReactNode;
  actions?: ReactNode;
}
export function ChatMessage({
  role,
  label,
  appearance = "plain",
  attachments,
  actions,
  children,
  className,
  ...props
}: ChatMessageProps) {
  return (
    <article
      aria-label={label ?? role}
      data-chat-role={role}
      className={cn(
        "min-w-0 [overflow-wrap:anywhere]",
        appearance === "conversation" &&
          "mx-auto w-full max-w-[46rem] px-3 py-1.5 text-uikit-13 leading-relaxed",
        className,
      )}
      {...props}
    >
      {label && (
        <div className="mb-1 text-uikit-12 font-medium text-uikit-muted">
          {label}
        </div>
      )}
      {appearance === "conversation" && role === "user" ? (
        <div className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap rounded-xl bg-uikit-ink-5 px-3 py-1.5">
          {children}
        </div>
      ) : (
        children
      )}
      {attachments != null && (
        <div className="mt-1 flex min-w-0 flex-wrap gap-2">{attachments}</div>
      )}
      {actions != null && (
        <div
          role="group"
          aria-label="Message actions"
          className="mt-1 flex flex-wrap items-center gap-1 text-uikit-muted"
        >
          {actions}
        </div>
      )}
    </article>
  );
}
