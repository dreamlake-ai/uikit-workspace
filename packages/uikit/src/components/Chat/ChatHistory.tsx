import { ArrowLeft } from "lucide-react";
import { type ComponentProps, type ReactNode } from "react";
import { Button } from "../Button";
import { Spinner } from "../Spinner";
import { cn } from "../../lib/utils";
import { buttonStyle } from "./ActivityRow";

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
        const step = ["ArrowDown", "ArrowUp", "Home", "End"].indexOf(event.key);
        if (step < 0) return;
        const rows = Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>(
            "[data-chat-history-row]:not(:disabled)",
          ),
        );
        const index = rows.indexOf(event.target as HTMLButtonElement);
        if (index < 0) return;
        event.preventDefault();
        event.stopPropagation();
        const next =
          step === 0
            ? (index + 1) % rows.length
            : step === 1
              ? (index + rows.length - 1) % rows.length
              : step === 2
                ? 0
                : rows.length - 1;
        rows[next].focus();
      }}
    >
      {(onBack || actions) && (
        <div className="flex items-center justify-between gap-2">
          {onBack && (
            <Button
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
          <h3 className="m-0 px-1.5 pb-1 pt-2 text-uikit-11 font-medium text-uikit-muted">
            {group.label}
          </h3>
          {group.items.map((item) => (
            <button
              type="button"
              data-chat-history-row=""
              key={item.id}
              aria-current={selectedId === item.id || undefined}
              disabled={item.disabled || !onSelect}
              onClick={() => onSelect?.(item.id)}
              className={cn(
                "flex min-h-9 w-full items-center gap-2 px-1.5 py-1.5 text-uikit-12 disabled:opacity-55 aria-[current=true]:bg-uikit-row-selected",
                buttonStyle,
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
                <span className="text-uikit-11 text-uikit-muted">Current</span>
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
            <Button size="sm" type="button" variant="action" onClick={onRetry}>
              Retry
            </Button>
          )}
        </p>
      )}
      {onLoadMore && !error && (
        <Button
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
            "flex min-h-9 w-full items-start gap-2 px-3.5 py-1.5 text-uikit-13 text-uikit-muted enabled:hover:text-uikit-ink",
            buttonStyle,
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
  );
}
