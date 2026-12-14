import { ChatHoverSurface } from "./ChatHoverSurface";
import { ArrowLeft } from "lucide-react";
import { type ComponentProps, type ReactNode } from "react";
import { Button } from "../Button";
import { Spinner } from "../Spinner";
import { cn } from "../../lib/utils";
import { moveChatListFocus } from "./moveChatListFocus";
import { chatItemStyle, chatHoverItem } from "./chatItemStyles";

export interface ChatHistoryItem {
  id: string;
  title: string;
  description?: string;
  status?: string;
  running?: boolean;
  disabled?: boolean;
}
export interface ChatHistoryGroup {
  id: string;
  label: string;
  items: readonly ChatHistoryItem[];
  /** Controls for this group appear beside its heading. */
  actions?: ReactNode;
  emptyText?: string;
}
export interface ChatHistoryProps extends Omit<
  ComponentProps<"section">,
  "onSelect"
> {
  groups: readonly ChatHistoryGroup[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  onBack?: () => void;
  onLoadMore?: () => void;
  onRetry?: () => void;
  loading?: boolean;
  error?: string;
  actions?: ReactNode;
  id?: string;
  label?: string;
}
export function ChatHistory({
  groups,
  selectedId,
  onSelect,
  onBack,
  onLoadMore,
  onRetry,
  loading,
  error,
  actions,
  children,
  id,
  label = "Sessions",
  className,
  onKeyDown,
  ...props
}: ChatHistoryProps) {
  return (
    <ChatHoverSurface>
      <section
        {...props}
        id={id}
        aria-label={label}
        data-chat-history=""
        className={cn("min-h-0 min-w-0 px-3 pb-2 text-uikit-ink", className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Escape" && onBack) {
            event.preventDefault();
            event.stopPropagation();
            onBack();
            return;
          }
          moveChatListFocus(event, "[data-chat-history-row]");
        }}
      >
        {(onBack || actions) && (
          <div className="flex items-center justify-between gap-2">
            {onBack && (
              <Button
                className={chatHoverItem}
                type="button"
                size="sm"
                variant="action"
                data-chat-history-back=""
                onClick={onBack}
                leftIcon={<ArrowLeft size={14} aria-hidden="true" />}
              >
                Back to chat
              </Button>
            )}
            {actions}
          </div>
        )}
        {groups.map((group) => (
          <div key={group.id} role="group" aria-label={group.label}>
            <div
              className={
                group.actions
                  ? "flex items-center justify-between gap-2 px-1.5 pb-1 pt-2"
                  : undefined
              }
            >
              <h3
                className={cn(
                  "m-0 text-uikit-11 font-medium text-uikit-muted",
                  !group.actions && "px-1.5 pb-1 pt-2",
                )}
              >
                {group.label}
              </h3>
              {group.actions}
            </div>
            {group.items.map((item) => (
              <button
                type="button"
                data-chat-history-row=""
                key={item.id}
                aria-current={selectedId === item.id || undefined}
                disabled={item.disabled || !onSelect}
                onClick={() => onSelect?.(item.id)}
                className={cn(
                  chatItemStyle,
                  "flex min-h-8 w-full items-center gap-2 rounded-[5px] px-1.5 py-[7px] text-uikit-12 disabled:opacity-55 aria-[current=true]:bg-[color-mix(in_srgb,var(--ink)_9%,transparent)] pointer-coarse:min-h-9",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{item.title}</span>
                  {item.description && (
                    <span className="block truncate text-uikit-11 text-uikit-muted">
                      {item.description}
                    </span>
                  )}
                </span>
                {item.running && <Spinner aria-hidden="true" />}
                {(item.status || item.running) && (
                  <span className="text-uikit-11 text-uikit-muted">
                    {item.status ?? "Running"}
                  </span>
                )}
                {selectedId === item.id && (
                  <span className="text-uikit-11 text-uikit-muted">
                    Current
                  </span>
                )}
              </button>
            ))}
            {!group.items.length && group.emptyText && (
              <p className="m-0 px-1.5 py-2 text-uikit-12 text-uikit-muted">
                {group.emptyText}
              </p>
            )}
          </div>
        ))}
        {children}
        {loading && (
          <p
            role="status"
            className="flex items-center gap-2 text-uikit-12 text-uikit-muted"
          >
            <Spinner aria-hidden="true" />
            Loading conversations…
          </p>
        )}
        {error && (
          <p role="status" className="text-uikit-12">
            {error}{" "}
            {onRetry && (
              <Button
                className={chatHoverItem}
                size="sm"
                type="button"
                variant="action"
                onClick={onRetry}
              >
                Retry
              </Button>
            )}
          </p>
        )}
        {onLoadMore && !error && (
          <Button
            className={chatHoverItem}
            size="sm"
            variant="action"
            type="button"
            disabled={loading}
            onClick={onLoadMore}
          >
            Load older conversations
          </Button>
        )}
      </section>
    </ChatHoverSurface>
  );
}

export interface ChatPrompt {
  id: string;
  label: string;
  icon?: ReactNode;
}
export interface ChatEmptyProps extends Omit<
  ComponentProps<"section">,
  "title"
> {
  title?: string;
  description?: string;
  prompts?: readonly ChatPrompt[];
  onPrompt?: (id: string) => void;
  children?: ReactNode;
}
export function ChatEmpty({
  title,
  description,
  prompts = [],
  onPrompt,
  children,
  className,
  ...props
}: ChatEmptyProps) {
  return (
    <ChatHoverSurface>
      <section
        aria-label={title ?? "Suggestions"}
        className={cn("min-w-0 px-2 py-2", className)}
        {...props}
      >
        {title && (
          <h3 className="m-0 px-3.5 py-2 text-uikit-14 font-medium">{title}</h3>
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
              "flex min-h-8 w-full items-center gap-2 px-3.5 py-1 text-uikit-13 text-uikit-muted enabled:hover:text-uikit-ink pointer-coarse:min-h-9",
              chatItemStyle,
            )}
          >
            {prompt.icon != null && (
              <span className="mt-0.5 inline-flex shrink-0" aria-hidden="true">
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
