import { ChatHoverSurface } from "./ChatHoverSurface";
import {
  AlertCircle,
  AudioLines,
  Check,
  Copy,
  GitBranchPlus,
  MoreHorizontal,
  Reply,
  RotateCcw,
  Square,
} from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { cn } from "../../lib/utils";
import { chatItemStyle } from "./chatItemStyles";
import { ChatContent, type ChatContentProps } from "./ChatContent";
import { Tooltip, TooltipContent } from "../Tooltip";
import { useComposedRef } from "../../lib/useModalPresence";

export interface ChatMessageProps extends Omit<
  ComponentProps<"article">,
  "role"
> {
  role: "user" | "assistant" | "system" | "tool";
  label?: string;
  appearance?: "plain" | "conversation";
  /** Visible, authorized message source. Copy uses this exact string, even when children override its rendering. */
  source?: string;
  format?: "text" | "markdown";
  sender?: string;
  /** Authorized identity icon beside the name and message actions. */
  avatar?: ReactNode;
  timestamp?: string;
  dateTime?: string;
  status?: string;
  attachments?: ReactNode;
  actions?: ReactNode;
  references?: ChatContentProps["references"];
  renderDirective?: ChatContentProps["renderDirective"];
  onCopyText?: (text: string) => void | Promise<void>;
  onReply?: () => void;
  onSpeak?: () => void;
  speaking?: boolean;
  onFork?: () => void;
  onRewind?: () => void;
  readOnly?: boolean;
}

const actionStyle = cn(
  chatItemStyle,
  "inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] text-uikit-muted hover:text-uikit-ink focus-visible:bg-uikit-ink-5 focus-visible:text-uikit-ink aria-pressed:text-uikit-ink pointer-coarse:size-9 [&_svg]:size-3 [&_svg]:stroke-[1.75]",
);
/** Compact action with transient help; the floating surface mounts only while
 * needed so a long transcript does not allocate an observer per action. */
export function MessageAction({
  label,
  children,
  onClick,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  onKeyDown,
  disabled,
  title: _title,
  className,
  ref,
  ...props
}: ComponentProps<"button"> & { label: string }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const mergedRef = useComposedRef(button, ref);
  const [hint, setHint] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const showHint = (open: boolean) => {
    clearTimeout(timer.current);
    setHint(open && !disabled);
    if (open && !disabled)
      timer.current = setTimeout(() => setHint(false), 1000);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (disabled) showHint(false);
  }, [disabled]);
  const visible = hint && !disabled;
  return (
    <>
      <button
        type="button"
        aria-label={label}
        className={cn(actionStyle, className)}
        {...props}
        ref={mergedRef}
        aria-describedby={
          [props["aria-describedby"], visible ? id : undefined]
            .filter(Boolean)
            .join(" ") || undefined
        }
        disabled={disabled}
        onMouseEnter={(event) => {
          showHint(true);
          onMouseEnter?.(event);
        }}
        onMouseLeave={(event) => {
          showHint(false);
          onMouseLeave?.(event);
        }}
        onFocus={(event) => {
          showHint(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          showHint(false);
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") showHint(false);
          onKeyDown?.(event);
        }}
        onClick={(event) => {
          showHint(false);
          onClick?.(event);
        }}
      >
        {children}
      </button>
      {visible && button.current && (
        <Tooltip
          open
          onOpenChange={showHint}
          anchorRect={button.current}
          showArrow={false}
        >
          <TooltipContent id={id}>{label}</TooltipContent>
        </Tooltip>
      )}
    </>
  );
}

function MessageCopy({
  source,
  onCopyText,
}: Pick<ChatMessageProps, "onCopyText"> & { source: string }) {
  const [receipt, setReceipt] = useState<{
    source: string;
    status: "copying" | "copied" | "failed";
  }>();
  const attempt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      attempt.current++;
      clearTimeout(timer.current);
    },
    [],
  );
  const result = receipt?.source === source ? receipt.status : undefined;
  const copy = async () => {
    const current = ++attempt.current;
    clearTimeout(timer.current);
    setReceipt({ source, status: "copying" });
    try {
      if (onCopyText) await onCopyText(source);
      else await navigator.clipboard.writeText(source);
      if (attempt.current !== current) return;
      setReceipt({ source, status: "copied" });
      timer.current = setTimeout(() => setReceipt(undefined), 1600);
    } catch {
      if (attempt.current === current) setReceipt({ source, status: "failed" });
    }
  };
  const Icon =
    result === "failed" ? AlertCircle : result === "copied" ? Check : Copy;
  return (
    <>
      <MessageAction
        data-chat-copy=""
        data-copied={result === "copied" || undefined}
        label={result === "copied" ? "Message copied" : "Copy message"}
        disabled={result === "copying"}
        onClick={copy}
      >
        <Icon
          size={13}
          strokeWidth={1.75}
          aria-hidden="true"
          className={cn(result === "copied" && "text-uikit-accent")}
        />
      </MessageAction>
      <span
        role="status"
        className={
          result === "failed"
            ? "text-uikit-12 text-uikit-danger"
            : "sr-only top-px start-px"
        }
      >
        {result === "failed"
          ? "Could not copy. Select the message text to copy it."
          : result === "copied"
            ? "Message copied."
            : ""}
      </span>
    </>
  );
}

// Fold long user requests at the product’s 240px cap. Rich links, buttons and host controls stay reachable by keyboard.
function UserBubble({
  children,
  source,
  block,
  format,
}: {
  children: ReactNode;
  source?: string;
  block: boolean;
  format: "text" | "markdown";
}) {
  const content = useRef<HTMLDivElement>(null);
  const [sizing, setSizing] = useState<{
    source: string;
    mode: "long" | "unrestricted";
  }>();
  const reported = useRef(sizing);
  const mode = sizing?.source === source ? sizing?.mode : undefined;
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  useLayoutEffect(() => {
    const node = content.current;
    if (!source || !node) return;
    const interactive = () =>
      block &&
      node.querySelector("a[href],button,input,select,textarea,[tabindex]");
    const update = (
      next: "long" | "unrestricted" | undefined,
      beforePaint = false,
    ) => {
      const previous = reported.current;
      if (previous?.mode === next && (!previous || previous.source === source))
        return;
      const value = next ? { source, mode: next } : undefined;
      reported.current = value;
      // The disclosure takes up space. Commit its arrival or departure within
      // this resize delivery so the footer already has its final position at paint.
      if (beforePaint && (next === "long" || previous?.mode === "long")) {
        flushSync(() => setSizing(value));
      } else {
        setSizing(value);
      }
    };
    const adjust = (height: number, beforePaint = false) => {
      // Keep a request at its natural height in scrollHeight's rounding interval.
      if (interactive()) update("unrestricted", beforePaint);
      else if (Math.round(height) > 241) update("long", beforePaint);
      else update(height > 240 ? "unrestricted" : undefined, beforePaint);
    };
    if (typeof ResizeObserver === "undefined") {
      const measure = () => adjust(node.scrollHeight);
      measure();
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    // Keep a rich request's links and controls reachable on its first paint.
    if (interactive()) update("unrestricted");
    const observer = new ResizeObserver(([entry]) => {
      if (entry) adjust(entry.contentRect.height, true);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [source, block, children]);
  return (
    <div
      data-chat-user-bubble=""
      className={cn(
        "msg-user-bubble ml-auto max-w-[calc(100%-16px)] rounded-xl bg-uikit-ink-5 px-3 py-[9px] text-start",
        block && (format === "markdown" || !source) ? "w-full" : "w-fit",
      )}
    >
      <div
        data-chat-user-text=""
        id={id}
        className={cn(
          "min-w-0 break-words",
          source &&
            mode !== "unrestricted" &&
            !expanded &&
            "max-h-60 overflow-hidden",
          mode === "long" &&
            !expanded &&
            "[mask-image:linear-gradient(to_bottom,black_calc(100%-40px),transparent)]",
        )}
      >
        {source ? (
          <div
            ref={content}
            className={block ? undefined : "whitespace-pre-wrap"}
          >
            {block ? children : source}
          </div>
        ) : (
          children
        )}
      </div>
      {mode === "long" && (
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={id}
            className="min-h-7 pointer-coarse:min-h-9 rounded px-1 font-uikit-mono text-uikit-11 text-uikit-muted hover:text-uikit-ink focus-visible:outline-2 focus-visible:outline-uikit-accent"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Show less" : "Show all"}
          </button>
        </div>
      )}
    </div>
  );
}

export function ChatMessage({
  role,
  label,
  source,
  format = role === "user" ? "text" : "markdown",
  sender,
  avatar,
  timestamp,
  dateTime,
  status,
  appearance,
  attachments,
  actions,
  references,
  renderDirective,
  onCopyText,
  onReply,
  onSpeak,
  speaking = false,
  onFork,
  onRewind,
  readOnly = false,
  children,
  className,
  ...props
}: ChatMessageProps) {
  const styled = appearance
    ? appearance === "conversation"
    : source != null || sender != null;
  const user = role === "user";
  const signature = sender ?? (styled ? label : undefined);
  const leadingIdentity = avatar != null;
  // Container sizing, not transcript observers, chooses the compact layout.
  // Keep host controls mounted so disclosures never reset an in-flight action.
  const secondaryActions =
    actions != null || (!readOnly && (onReply || onSpeak || onRewind));
  const otherActions = secondaryActions || (!readOnly && onFork);
  const [expandedActions, setExpandedActions] = useState(false);
  const secondaryId = useId();
  const moreAction = useRef<HTMLButtonElement>(null);
  const secondaryGroup = useRef<HTMLDivElement>(null);
  const focusSecondary = useRef(false);
  useLayoutEffect(() => {
    if (expandedActions && focusSecondary.current) {
      secondaryGroup.current
        ?.querySelector<HTMLElement>(
          "button:not(:disabled),[href],input:not(:disabled),[tabindex='0']",
        )
        ?.focus();
    }
    focusSecondary.current = false;
  }, [expandedActions]);
  const showControls = !!source || otherActions;
  const body =
    children ??
    (source && format === "text" ? (
      <span className="whitespace-pre-wrap">{source}</span>
    ) : source ? (
      <ChatContent
        text={source}
        mode={!readOnly && renderDirective ? "live" : "read-only"}
        references={references}
        renderDirective={renderDirective}
      />
    ) : null);
  const files = attachments != null && (
    <div
      data-chat-message-attachments=""
      className={cn(
        "flex min-w-0 flex-wrap gap-1.5",
        user && "mb-1.5 justify-end ps-4 [&_[data-chat-attachment]]:items-end",
      )}
    >
      {attachments}
    </div>
  );
  return (
    <article
      aria-label={label ?? sender ?? role}
      data-chat-role={role}
      className={cn(
        "group/chat-message min-w-0 [overflow-wrap:anywhere]",
        user && "msg-user-row",
        styled &&
          "mx-auto w-full max-w-[46rem] px-3 py-1.5 text-uikit-13 leading-normal",
        className,
      )}
      {...props}
    >
      {!styled && label && (
        <div className="mb-1 text-uikit-12 font-medium text-uikit-muted">
          {label}
        </div>
      )}
      {user && files}
      {styled && user && body != null ? (
        <UserBubble
          source={source}
          format={format}
          block={
            format === "markdown" ||
            (children != null && typeof children === "object")
          }
        >
          {body}
        </UserBubble>
      ) : (
        body
      )}
      {!user && files}
      {(showControls || signature || avatar || timestamp || status) && (
        <ChatHoverSurface>
          <div
            data-chat-message-footer=""
            className={cn(
              "@container/message-signature mt-1 min-w-0 [--chat-message-action-size:20px] pointer-coarse:[--chat-message-action-size:36px] [&:not(:has([data-chat-secondary-actions]_:is(button,a,input,select,textarea,[tabindex])))_[data-chat-more-actions]]:hidden",
              user && !leadingIdentity ? "justify-end" : "justify-start",
            )}
          >
            <div
              className={cn(
                "flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 [justify-content:inherit] @min-[22rem]/message-signature:pointer-fine:flex-nowrap @min-[32rem]/message-signature:pointer-coarse:flex-nowrap",
              )}
            >
              {(avatar || signature) && (
                <div
                  data-chat-message-identity=""
                  className="inline-flex min-w-0 shrink items-center gap-1.5 [--chat-signature-name-width:100%] @min-[22rem]/message-signature:pointer-fine:[--chat-signature-name-width:30%] @min-[32rem]/message-signature:pointer-coarse:[--chat-signature-name-width:30%]"
                  style={{
                    maxWidth: `min(var(--chat-signature-name-width), calc(100% - ${Number(!!source) + Number(!readOnly && !!onFork) + Number(!!secondaryActions)} * (var(--chat-message-action-size) + 4px)))`,
                  }}
                >
                  {avatar && (
                    <span
                      data-chat-avatar=""
                      aria-hidden="true"
                      className="inline-flex shrink-0"
                    >
                      {avatar}
                    </span>
                  )}
                  {signature && (
                    <span
                      data-chat-message-signature=""
                      className="min-w-0 truncate font-uikit-mono text-uikit-11 font-medium text-uikit-muted"
                    >
                      {signature}
                    </span>
                  )}
                </div>
              )}
              {!readOnly && onFork && (
                <MessageAction label="Fork from here" onClick={onFork}>
                  <GitBranchPlus size={13} aria-hidden="true" />
                </MessageAction>
              )}
              {secondaryActions && (
                <>
                  <MessageAction
                    ref={moreAction}
                    data-chat-more-actions=""
                    label="More message actions"
                    aria-expanded={expandedActions}
                    aria-controls={secondaryId}
                    // The embedded chat's scoped .inline-flex must not override either breakpoint.
                    className="@min-[22rem]/message-signature:pointer-fine:hidden! @min-[32rem]/message-signature:pointer-coarse:hidden!"
                    onClick={(event) => {
                      focusSecondary.current = event.detail === 0;
                      setExpandedActions((open) => !open);
                    }}
                    onKeyDown={(event) => {
                      // A pointer click leaves focus on this trigger. Escape
                      // collapses the actions here, not an enclosing panel.
                      if (event.key !== "Escape" || !expandedActions) return;
                      event.preventDefault();
                      event.stopPropagation();
                      setExpandedActions(false);
                    }}
                  >
                    <MoreHorizontal size={13} aria-hidden="true" />
                  </MessageAction>
                  <div
                    id={secondaryId}
                    ref={secondaryGroup}
                    role="group"
                    aria-label="Message actions"
                    data-chat-secondary-actions=""
                    data-expanded={expandedActions || undefined}
                    className="order-2 min-w-0 basis-full flex-wrap items-center gap-0.5 [justify-content:inherit] [display:none] data-[expanded]:flex @min-[22rem]/message-signature:pointer-fine:order-none @min-[22rem]/message-signature:pointer-fine:flex @min-[22rem]/message-signature:pointer-fine:basis-auto @min-[32rem]/message-signature:pointer-coarse:order-none @min-[32rem]/message-signature:pointer-coarse:flex @min-[32rem]/message-signature:pointer-coarse:basis-auto"
                    onFocusCapture={(event) => {
                      // Focus in a portalled player or dialog is outside this row.
                      if (event.currentTarget.contains(event.target))
                        setExpandedActions(true);
                    }}
                    onKeyDown={(event) => {
                      if (
                        event.key !== "Escape" ||
                        !expandedActions ||
                        (moreAction.current &&
                          getComputedStyle(moreAction.current).display ===
                            "none")
                      )
                        return;
                      event.preventDefault();
                      event.stopPropagation();
                      setExpandedActions(false);
                      moreAction.current?.focus();
                    }}
                  >
                    {!readOnly && onReply && (
                      <MessageAction
                        label="Reply to this message"
                        onClick={onReply}
                      >
                        <Reply size={13} aria-hidden="true" />
                      </MessageAction>
                    )}
                    {!readOnly && onSpeak && (
                      <MessageAction
                        label={speaking ? "Stop reading" : "Read aloud"}
                        aria-pressed={speaking}
                        onClick={onSpeak}
                      >
                        {speaking ? (
                          <Square size={13} aria-hidden="true" />
                        ) : (
                          <AudioLines size={13} aria-hidden="true" />
                        )}
                      </MessageAction>
                    )}
                    {!readOnly && onRewind && (
                      <MessageAction label="Rewind to here" onClick={onRewind}>
                        <RotateCcw size={13} aria-hidden="true" />
                      </MessageAction>
                    )}
                    {actions}
                  </div>
                </>
              )}
              {source && (
                <div
                  role={!otherActions && source ? "group" : undefined}
                  aria-label={
                    !otherActions && source ? "Message actions" : undefined
                  }
                  className="inline-flex min-w-0 max-w-full items-center gap-0.5"
                >
                  <MessageCopy source={source} onCopyText={onCopyText} />
                </div>
              )}
            </div>
            {status && (
              <div className="flex min-w-0 [justify-content:inherit] font-uikit-mono text-uikit-11 text-uikit-muted">
                <span>{status}</span>
              </div>
            )}
            {timestamp && (
              <time
                dateTime={dateTime}
                className={cn(
                  "order-last block w-full min-w-0 basis-full text-center font-uikit-mono text-uikit-11 text-uikit-muted",
                  showControls &&
                    "motion-safe:transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover/chat-message:opacity-75 pointer-fine:group-focus-within/chat-message:opacity-75",
                )}
              >
                {timestamp}
              </time>
            )}
          </div>
        </ChatHoverSurface>
      )}
    </article>
  );
}
