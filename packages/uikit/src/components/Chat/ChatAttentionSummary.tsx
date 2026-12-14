import { ChatHoverSurface } from "./ChatHoverSurface";
import {
  CircleDot,
  MessageSquareReply,
  X,
  type LucideIcon,
} from "lucide-react";
import { useId, type ReactNode } from "react";
import { Button } from "../Button";
import { cn } from "../../lib/utils";
import { chatItemStyle, chatHoverItem } from "./chatItemStyles";
import { Spinner } from "../Spinner";
import { chatResourceHref } from "./chatResourceHref";

export type ChatAttentionItem = {
  id: string;
  kind?: string;
  title: string;
  detail?: string;
  at?: string;
  href?: string;
  action?: "open" | "reply";
  icon?: LucideIcon;
};
export type ChatAttentionGroup = {
  id: string;
  label: string;
  count?: number;
  items: readonly ChatAttentionItem[];
};

function Row({ item }: { item: ChatAttentionItem }) {
  const href = chatResourceHref(item.href);
  const Icon = item.icon ?? CircleDot;
  const detailId = useId();
  const hasDetail = !!(item.detail || item.at);
  const reply = item.action === "reply";
  const row =
    "flex min-h-8 min-w-0 items-start gap-2 px-2 py-1.5 text-uikit-13 pointer-coarse:min-h-9";
  const content = (
    <>
      <Icon
        size={14}
        strokeWidth={2}
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-uikit-muted"
      />
      <span className="min-w-0 flex-1">
        <span
          title={item.title}
          className="agent-attention-title block truncate font-medium"
        >
          {item.title}
        </span>
        {hasDetail && (
          <span
            id={detailId}
            className="agent-attention-detail block break-words text-uikit-12 text-uikit-muted"
          >
            {item.detail}
            {item.detail && item.at && " · "}
            {item.at}
          </span>
        )}
      </span>
      {href && (
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 items-center gap-1 text-uikit-12 text-uikit-muted"
        >
          {reply && <MessageSquareReply size={13} />}
          {reply ? "Reply" : "Open"}
        </span>
      )}
    </>
  );
  return (
    <li data-kind={item.kind}>
      {href ? (
        <a
          href={href}
          aria-label={reply ? `Reply to ${item.title}` : `Open ${item.title}`}
          aria-describedby={hasDetail ? detailId : undefined}
          className={cn(row, chatItemStyle, "text-uikit-ink no-underline")}
        >
          {content}
        </a>
      ) : (
        <div className={row}>{content}</div>
      )}
    </li>
  );
}

export function ChatAttentionSummary({
  title = "What Needs You",
  label = "What needs you",
  status = "ok",
  groups = [],
  error,
  loadingContent,
  note,
  onClose,
  onAsk,
}: {
  title?: string;
  label?: string;
  status?: "loading" | "ok" | "error";
  groups?: readonly ChatAttentionGroup[];
  error?: string;
  loadingContent?: ReactNode;
  note?: string;
  onClose?: () => void;
  onAsk?: () => void;
}) {
  return (
    <ChatHoverSurface>
      <section
        className="agent-attention min-h-0 overflow-y-auto overscroll-contain px-3 py-2 text-uikit-ink"
        aria-label={label}
        aria-busy={status === "loading"}
      >
        <header className="agent-attention-head flex items-center justify-between">
          <h2 className="m-0 text-uikit-14 font-semibold">{title}</h2>
          {onClose && (
            <Button
              type="button"
              variant="action"
              size="sm"
              icon
              tone="muted"
              className={chatHoverItem + " pointer-coarse:size-9"}
              aria-label="Close summary"
              onClick={onClose}
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </Button>
          )}
        </header>
        {status === "loading" &&
          (loadingContent ?? (
            <p role="status" className="flex items-center gap-2">
              <Spinner />
              Checking…
            </p>
          ))}
        {status === "error" && (
          <p role="alert" className="agent-attention-empty">
            {error}
          </p>
        )}
        {status === "ok" && (
          <>
            {!groups.some((group) => group.items.length || group.count) ? (
              <p className="agent-attention-empty">
                Nothing is waiting on you.
              </p>
            ) : (
              groups
                .filter((g) => g.items.length || g.count)
                .map(({ id: key, label: title, count, items }) => (
                  <div key={key} className="agent-attention-group mt-2">
                    <h3 className="m-0 text-uikit-12 font-medium">
                      {title}{" "}
                      <span className="agent-attention-count text-uikit-muted">
                        {count ?? items.length}
                      </span>
                    </h3>
                    <ul className="m-0 list-none p-0">
                      {items.map((item) => (
                        <Row key={item.id} item={item} />
                      ))}
                    </ul>
                  </div>
                ))
            )}
            {note && <p className="agent-attention-note">{note}</p>}
            {onAsk && (
              <Button
                type="button"
                variant="action"
                size="sm"
                className={chatHoverItem + " pointer-coarse:min-h-9"}
                onClick={onAsk}
              >
                Ask the agent about these
              </Button>
            )}
          </>
        )}
      </section>
    </ChatHoverSurface>
  );
}
