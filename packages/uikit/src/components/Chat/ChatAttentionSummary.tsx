import {
  CircleDot,
  MessageSquareReply,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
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
  return (
    <li
      className="agent-attention-row flex min-w-0 items-start gap-2 py-1.5 text-uikit-13"
      data-kind={item.kind}
    >
      <Icon
        size={14}
        strokeWidth={2}
        aria-hidden="true"
        className="mt-[2px] shrink-0"
      />
      <div className="min-w-0 flex-1">
        {href ? (
          <a
            href={href}
            className="agent-attention-title font-medium hover:underline"
          >
            {item.title}
          </a>
        ) : (
          <span className="font-medium">{item.title}</span>
        )}
        <p className="agent-attention-detail m-0 text-uikit-12 text-uikit-muted">
          {item.detail}
          {item.at ? <span> · {item.at}</span> : null}
        </p>
      </div>
      <div className="agent-attention-actions">
        {href && item.action === "reply" && (
          <a
            href={href}
            className="agent-attention-action inline-flex items-center gap-1 rounded px-1 text-uikit-12 hover:bg-uikit-faint"
            aria-label={`Reply to ${item.title}`}
          >
            <MessageSquareReply size={13} strokeWidth={2} aria-hidden="true" />
            Reply
          </a>
        )}
        {href && item.action !== "reply" && (
          <a
            href={href}
            className="agent-attention-action inline-flex items-center gap-1 rounded px-1 text-uikit-12 hover:bg-uikit-faint"
            aria-label={`Open ${item.title}`}
          >
            Open
          </a>
        )}
      </div>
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
    <section
      className="agent-attention min-h-0 overflow-y-auto overscroll-contain px-3 py-2 text-uikit-ink"
      aria-label={label}
      aria-busy={status === "loading"}
    >
      <header className="agent-attention-head flex items-center justify-between">
        <h2 className="m-0 text-uikit-14 font-semibold">{title}</h2>
        {onClose && (
          <button
            type="button"
            className="agent-attention-close"
            aria-label="Close summary"
            onClick={onClose}
          >
            <X size={14} strokeWidth={2} aria-hidden="true" />
          </button>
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
            <p className="agent-attention-empty">Nothing is waiting on you.</p>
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
            <button
              type="button"
              className="agent-attention-ask"
              onClick={onAsk}
            >
              Ask the agent about these
            </button>
          )}
        </>
      )}
    </section>
  );
}
