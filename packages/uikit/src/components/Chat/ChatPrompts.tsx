import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/utils";
import { ChatHoverSurface } from "./ChatHoverSurface";
import { chatItemStyle } from "./chatItemStyles";

export interface ChatPrompt {
  id: string;
  label: string;
  icon?: ReactNode;
}
export interface ChatPromptsProps extends Omit<
  ComponentProps<"section">,
  "title"
> {
  title?: string;
  description?: string;
  prompts?: readonly ChatPrompt[];
  onPrompt?: (id: string) => void;
  children?: ReactNode;
}
export function ChatPrompts({
  title,
  description,
  prompts = [],
  onPrompt,
  children,
  className,
  ...props
}: ChatPromptsProps) {
  return (
    <ChatHoverSurface>
      <section
        aria-label="Suggestions"
        className={cn("mb-1 min-w-0", className)}
        {...props}
      >
        {title && (
          <p
            data-agent-starters-prompt=""
            className="m-0 mb-1 px-3.5 text-uikit-13 leading-5 text-uikit-muted"
          >
            {title}
          </p>
        )}
        {description && (
          <p className="m-0 px-3.5 pb-2 text-uikit-13 text-uikit-muted">
            {description}
          </p>
        )}
        {children}
        {prompts.map((prompt) => (
          <button
            key={prompt.id}
            type="button"
            disabled={!onPrompt}
            onClick={() => onPrompt?.(prompt.id)}
            className={cn(
              chatItemStyle,
              "flex w-full items-start gap-2 rounded-[12px] px-3.5 py-1.5 text-uikit-13 leading-snug text-uikit-muted enabled:hover:text-uikit-ink focus-visible:text-uikit-ink",
            )}
          >
            {prompt.icon != null && (
              <span
                className="mt-[2px] inline-flex shrink-0"
                aria-hidden="true"
              >
                {prompt.icon}
              </span>
            )}
            <span className="min-w-0">{prompt.label}</span>
          </button>
        ))}
      </section>
    </ChatHoverSurface>
  );
}
