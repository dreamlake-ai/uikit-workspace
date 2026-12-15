import { ChatLinkPolicy, type ChatLinkResolver } from "./ChatLink";
import { History } from "lucide-react";
import { chatHoverItem } from "./chatItemStyles";
import { ChatHoverFallback, ChatHoverSurface } from "./ChatHoverSurface";
import {
  useEffect,
  useRef,
  useState,
  useId,
  type ComponentProps,
  type ReactNode,
  type Ref,
  type UIEventHandler,
} from "react";
import {
  ChatPanelTranscript,
  type ChatPanelTranscriptOptions,
} from "./ChatPanelTranscript";
import { ChatHistory, type ChatHistoryProps } from "./ChatHistory";
export type { ChatPanelTranscriptOptions } from "./ChatPanelTranscript";
import { ChatControlsEnabled } from "./ChatAnchoredPopup";
import { ChatViewport, type ChatScrollOptions } from "./ChatViewport";
import { cn } from "../../lib/utils";
import { Button, type ButtonProps } from "../Button";
import { TabRow, type TabRowProps } from "../TabRow";

export interface ChatPanelProps<Item = unknown>
  extends ComponentProps<"section">, ChatScrollOptions {
  resolveLink?: ChatLinkResolver;
  heading?: ChatPanelHeaderProps;
  historyList?: ChatHistoryProps;
  transcript?: ChatPanelTranscriptOptions<Item>;
  onViewChange?: (view: "conversation" | "history") => void;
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
export function ChatPanel<Item = unknown>({
  resolveLink,
  heading,
  historyList,
  transcript,
  onViewChange,
  header,
  notice,
  children,
  composer,
  composerInHistory = false,
  history,
  view,
  scrollOwner = "panel",
  sessionKey,
  followOutput,
  bottomThreshold,
  scrollRef,
  onBodyScroll,
  appearance = "window",
  className,
  ...props
}: ChatPanelProps<Item>) {
  const [localView, setLocalView] = useState<"conversation" | "history">(
    "conversation",
  );
  const historyId = useId();
  const showingHistory =
    (view ?? localView) === "history" &&
    (history != null || historyList != null);
  const changeView = (next: "conversation" | "history") => {
    if (view === undefined) setLocalView(next);
    onViewChange?.(next);
  };
  const canChangeView = view === undefined || !!onViewChange;
  const panelHeader =
    header ??
    ((heading || historyList) && (
      <ChatPanelHeader
        {...heading}
        title={heading?.title ?? "Conversation"}
        leading={
          <>
            {historyList && (
              <ChatPanelAction
                label="Recent conversations"
                icon={<History size={16} />}
                className="relative size-[22px] min-h-[22px] min-w-[22px] rounded-[6px] opacity-100 after:absolute after:-inset-px after:content-[''] pointer-coarse:min-h-[22px] pointer-coarse:min-w-[22px]"
                aria-expanded={showingHistory}
                aria-controls={showingHistory ? historyId : undefined}
                disabled={!canChangeView}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" && !showingHistory) {
                    event.preventDefault();
                    changeView("history");
                  }
                }}
                onClick={() =>
                  changeView(showingHistory ? "conversation" : "history")
                }
              />
            )}
            {heading?.leading}
          </>
        }
      />
    ));
  const headerContainer = useRef<HTMLDivElement>(null);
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
    // A closed tab loses its DOM node. Keep keyboard navigation inside the panel.
    if (
      headerFocus.current &&
      !headerFocus.current.isConnected &&
      document.activeElement === document.body
    ) {
      const next = showingHistory
        ? historyView.current?.querySelector<HTMLElement>(
            "button:not(:disabled)",
          )
        : headerContainer.current?.querySelector<HTMLElement>(
            '[role="tab"][aria-selected=true]',
          );
      next?.focus({ preventScroll: true });
    }
    previousView.current = showingHistory;
  }, [showingHistory, heading?.tabs?.value]);
  // A covered virtual list must keep its measured dimensions and the reader's position.
  const stage = (
    <>
      {showingHistory && (
        <div
          id={historyId}
          ref={historyView}
          data-chat-panel-history=""
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain",
            transcript && "absolute inset-0 z-[1]",
          )}
        >
          {history ??
            (historyList && (
              <ChatHistory
                {...historyList}
                onBack={
                  canChangeView || historyList.onBack
                    ? () => {
                        historyList.onBack?.();
                        changeView("conversation");
                      }
                    : undefined
                }
                onSelect={
                  historyList.onSelect &&
                  ((id) => {
                    historyList.onSelect?.(id);
                    changeView("conversation");
                  })
                }
              />
            ))}
        </div>
      )}
      <ChatControlsEnabled.Provider value={!showingHistory}>
        <div
          data-chat-panel-conversation=""
          hidden={showingHistory && !transcript}
          aria-hidden={showingHistory || undefined}
          inert={showingHistory}
          className={cn(
            "flex min-h-[min(96px,25%)] min-w-0 flex-1 flex-col [&[hidden]]:hidden",
            showingHistory && transcript && "invisible",
          )}
        >
          {transcript ? (
            <ChatPanelTranscript
              key={sessionKey}
              transcript={transcript}
              sessionKey={sessionKey}
              followOutput={followOutput}
              bottomThreshold={bottomThreshold}
              scrollRef={scrollRef}
              onBodyScroll={onBodyScroll}
            />
          ) : scrollOwner === "panel" ? (
            <ChatViewport
              data-chat-panel-body=""
              role={heading || historyList ? "log" : undefined}
              aria-live={heading || historyList ? "off" : undefined}
              aria-label={heading || historyList ? "Conversation" : undefined}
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
      </ChatControlsEnabled.Provider>
    </>
  );
  return (
    <ChatLinkPolicy.Provider value={resolveLink}>
      <section
        aria-label="Agent chat"
        data-chat-panel={appearance}
        className={cn(
          "relative isolate flex h-full min-h-0 min-w-0 flex-col overflow-hidden font-uikit-ui text-uikit-ink",
          appearance === "window"
            ? "uikit-chat-window rounded-[14px]"
            : "bg-uikit-bg",
          className,
        )}
        {...props}
      >
        {panelHeader != null && (
          <div
            ref={headerContainer}
            data-chat-panel-header=""
            className="shrink-0"
            onFocusCapture={(event) => {
              headerFocus.current = event.target;
            }}
          >
            {panelHeader}
          </div>
        )}
        {transcript ? (
          <div className="relative flex min-h-[min(96px,25%)] min-w-0 flex-1 flex-col">
            {stage}
          </div>
        ) : (
          stage
        )}
        <ChatControlsEnabled.Provider value={!showingHistory}>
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
    </ChatLinkPolicy.Provider>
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
            "bg-[var(--dl-shell-bg,var(--uikit-workspace-bg))] [--uikit-document-surface:var(--uikit-chat-face,var(--bg))] [--uikit-document-strip-surface:var(--dl-shell-bg,var(--uikit-workspace-bg))]",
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

// Closing a tab only changes the working set. History and drafts belong to the host.
function useSessions(
  sessions: readonly { id: string; title: string; shortTitle?: string }[],
) {
  const [ids, setIds] = useState(() => sessions.map((item) => item.id));
  const [selected, setSelected] = useState(ids[0]);
  const [view, setView] = useState<"conversation" | "history">("conversation");
  const catalog = new Map(sessions.map((item) => [item.id, item]));
  const visible = ids.flatMap((id) => catalog.get(id) ?? []);
  const active = visible.find((item) => item.id === selected) ?? visible[0];
  const selectedId = active?.id ?? "";
  function open(id: string) {
    if (!catalog.has(id)) return;
    setIds((current) => (current.includes(id) ? current : [...current, id]));
    setSelected(id);
    setView("conversation");
  }
  function close(id: string) {
    const index = visible.findIndex((item) => item.id === id);
    setIds((current) => current.filter((key) => key !== id));
    if (id === selectedId)
      setSelected(visible[index + 1]?.id ?? visible[index - 1]?.id ?? "");
  }
  const panelProps: Pick<
    ChatPanelProps,
    "heading" | "sessionKey" | "view" | "onViewChange" | "historyList"
  > = {
    sessionKey: selectedId,
    heading: active
      ? {
          tabs: {
            tabs: visible.map(({ id, title, shortTitle }) => ({
              value: id,
              label: title,
              labelContent: shortTitle,
            })),
            value: selectedId,
            onValueChange: open,
            onClose: close,
          },
        }
      : { title: "Recent conversations" },
    view: active ? view : "history",
    onViewChange: active ? setView : undefined,
    historyList: {
      groups: [{ id: "recent", label: "Recent", items: sessions }],
      selectedId,
      onSelect: open,
    },
  };
  return { selectedId, open, close, panelProps };
}
ChatPanel.useSessions = useSessions;
