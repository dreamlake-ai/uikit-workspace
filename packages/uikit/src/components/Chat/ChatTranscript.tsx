import type { ComponentProps } from "react";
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
