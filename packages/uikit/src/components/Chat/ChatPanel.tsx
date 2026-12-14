import { chatHoverItem } from "./chatItemStyles";
import { ChatHoverFallback, ChatHoverSurface } from "./ChatHoverSurface";
import {
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
  type Ref,
  type UIEventHandler,
} from "react";
import { ChatControlsEnabled } from "./ChatAnchoredPopup";
import { ChatViewport, type ChatScrollOptions } from "./ChatViewport";
import { cn } from "../../lib/utils";
import { Button, type ButtonProps } from "../Button";
import { TabRow, type TabRowProps } from "../TabRow";

export interface ChatPanelProps
  extends ComponentProps<"section">, ChatScrollOptions {
  header?: ReactNode;
  notice?: ReactNode;
  composer?: ReactNode;
  /** Keep the current draft visible and disabled when viewing history. */
  composerInHistory?: boolean;
  history?: ReactNode;
  view?: "conversation" | "history";
  /** Give a virtual list or an existing transcript exclusive scroll ownership. */
  scrollOwner?: "panel" | "content";
  scrollRef?: Ref<HTMLDivElement>;
  onBodyScroll?: UIEventHandler<HTMLDivElement>;
  appearance?: "window" | "embedded";
}

/** One bounded window. The host owns its size, position, current conversation and data. */
export function ChatPanel({
  header,
  notice,
  children,
  composer,
  composerInHistory = false,
  history,
  view = "conversation",
  scrollOwner = "panel",
  sessionKey,
  followOutput,
  bottomThreshold,
  scrollRef,
  onBodyScroll,
  appearance = "window",
  className,
  ...props
}: ChatPanelProps) {
  const showingHistory = view === "history" && history != null;
  const headerFocus = useRef<HTMLElement | null>(null);
  const previousView = useRef(showingHistory);
  const historyView = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      !previousView.current &&
      showingHistory &&
      headerFocus.current === document.activeElement
    ) {
      const target =
        historyView.current?.querySelector<HTMLElement>(
          '[aria-current="true"]:not(:disabled)',
        ) ??
        historyView.current?.querySelector<HTMLElement>(
          "button:not(:disabled)",
        );
      target?.focus({ preventScroll: true });
    }
    if (
      previousView.current &&
      !showingHistory &&
      headerFocus.current?.isConnected &&
      document.activeElement === document.body
    ) {
      headerFocus.current.focus({ preventScroll: true });
    }
    previousView.current = showingHistory;
  }, [showingHistory]);
  return (
    <section
      aria-label="Agent chat"
      data-chat-panel={appearance}
      className={cn(
        "relative isolate flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-uikit-bg font-uikit-ui text-uikit-ink",
        appearance === "window" && "rounded-[14px] shadow-uikit-soft",
        className,
      )}
      {...props}
    >
      {header != null && (
        <div
          data-chat-panel-header=""
          className="shrink-0"
          onFocusCapture={(event) => {
            headerFocus.current = event.target;
          }}
        >
          {header}
        </div>
      )}
      {showingHistory && (
        <div
          ref={historyView}
          data-chat-panel-history=""
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain"
        >
          {history}
        </div>
      )}
      <ChatControlsEnabled.Provider value={!showingHistory}>
        <div
          data-chat-panel-conversation=""
          hidden={showingHistory}
          inert={showingHistory}
          className="flex min-h-[min(96px,25%)] min-w-0 flex-1 flex-col [&[hidden]]:hidden"
        >
          {scrollOwner === "panel" ? (
            <ChatViewport
              data-chat-panel-body=""
              ref={scrollRef}
              onScroll={onBodyScroll}
              sessionKey={sessionKey}
              followOutput={followOutput}
              bottomThreshold={bottomThreshold}
            >
              {children}
            </ChatViewport>
          ) : (
            <div
              data-chat-panel-body=""
              ref={scrollRef}
              onScroll={onBodyScroll}
              className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
            >
              {children}
            </div>
          )}
          {notice != null && (
            <div
              data-chat-panel-notice=""
              role="status"
              className="shrink-0 px-3 py-1 text-uikit-12 text-uikit-muted"
            >
              {notice}
            </div>
          )}
        </div>
        {composer != null && (
          <fieldset
            data-chat-panel-composer=""
            disabled={showingHistory}
            inert={showingHistory}
            onClickCapture={
              showingHistory
                ? (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                  }
                : undefined
            }
            onAuxClickCapture={
              showingHistory
                ? (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                  }
                : undefined
            }
            onKeyDownCapture={
              showingHistory
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.stopPropagation();
                    }
                  }
                : undefined
            }
            hidden={showingHistory && !composerInHistory}
            className="m-0 min-h-0 min-w-0 shrink overflow-y-auto overscroll-contain border-0 p-0 [&[hidden]]:hidden"
          >
            {composer}
          </fieldset>
        )}
      </ChatControlsEnabled.Provider>
    </section>
  );
}

export interface ChatPanelHeaderProps extends Omit<
  ComponentProps<"header">,
  "title"
> {
  title?: ReactNode;
  tabs?: TabRowProps;
  titleAction?: ReactNode;
  leading?: ReactNode;
  actions?: ReactNode;
}
export function ChatPanelHeader({
  title,
  tabs,
  titleAction,
  leading,
  actions,
  children,
  className,
  ...props
}: ChatPanelHeaderProps) {
  return (
    <ChatHoverSurface>
      <header
        aria-label="Conversation controls"
        {...props}
        className={cn(
          "flex min-h-10 min-w-0 shrink-0 items-center gap-1 px-3 pt-1.5",
          (tabs || children) &&
            "bg-[var(--dl-shell-bg,var(--color-uikit-ink-5))]",
          className,
        )}
      >
        {leading}
        <div
          className={cn(
            "flex min-h-[34px] min-w-0 flex-1 items-center",
            !children && "agent-session-heading",
          )}
        >
          {children ??
            (tabs ? (
              <ChatHoverSurface nativeTabs>
                <div
                  data-agent-tabs=""
                  role="group"
                  aria-label="Open conversations"
                  className="min-w-0 flex-1 overflow-hidden [--uikit-document-hover-bg:var(--uikit-document-inactive-bg,var(--uikit-document-strip-surface,var(--uikit-workspace-bg)))] [--uikit-document-action-hover-bg:transparent] [&_.uikit-document-tab-close:hover]:bg-transparent! [&>[data-uikit-hover-slider]]:z-[4]"
                >
                  <TabRow
                    startEdge="flush"
                    minTabWidth={72}
                    preferredTabWidth={160}
                    minTabHeight={32}
                    aria-label="Conversation tabs"
                    {...tabs}
                    className={cn(
                      "uikit-tab-row-compact w-full min-w-0",
                      tabs.className,
                    )}
                  />
                </div>
              </ChatHoverSurface>
            ) : (
              <>
                <span
                  data-agent-session-title=""
                  className="agent-session-title inline-flex h-[22px] min-w-0 max-w-full items-center gap-[5px] ps-[13px] pe-1 text-uikit-12 font-medium"
                >
                  <span className="truncate">{title}</span>
                </span>
                {titleAction}
              </>
            ))}
        </div>
        {actions}
      </header>
    </ChatHoverSurface>
  );
}

export interface ChatPanelActionProps extends Omit<
  ButtonProps,
  "icon" | "children" | "href" | "asChild"
> {
  label: string;
  icon: ReactNode;
}
export function ChatPanelAction({
  label,
  icon,
  className,
  ...props
}: ChatPanelActionProps) {
  return (
    <ChatHoverFallback>
      <Button
        type="button"
        variant="action"
        size="sm"
        icon
        aria-label={label}
        title={label}
        data-variant={props.variant ?? "action"}
        data-size={props.size ?? "sm"}
        className={cn(
          chatHoverItem,
          "aria-expanded:opacity-100 pointer-coarse:min-h-9 pointer-coarse:min-w-9",
          className,
        )}
        {...props}
      >
        <span aria-hidden="true" className="inline-flex">
          {icon}
        </span>
      </Button>
    </ChatHoverFallback>
  );
}
