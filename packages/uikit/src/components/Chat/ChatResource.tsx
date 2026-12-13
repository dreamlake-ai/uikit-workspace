import { ChevronRight, FileText } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import { Button } from "../Button";
import { chatItemStyle } from "./chatItemStyles";
import { chatResourceHref } from "./chatResourceHref";

export interface ChatResourceProps extends Omit<
  ComponentProps<"div">,
  "title"
> {
  title: string;
  description?: string;
  icon?: ReactNode;
  kind?: string;
  thumbnail?: ReactNode;
  href?: string;
  target?: ComponentProps<"a">["target"];
  rel?: string;
  onOpen?: () => void;
  /** Open children below this row. Links and host actions keep their own behavior. */
  collapsible?: boolean;
}
/** A file, Memo, Artifact or other referenced result. The host supplies authorized preview content. */
export function ChatResource({
  title,
  description,
  icon,
  kind,
  thumbnail,
  href,
  target,
  rel,
  onOpen,
  onKeyDown,
  collapsible = false,
  children,
  className,
  ...props
}: ChatResourceProps) {
  const safeHref = chatResourceHref(href);
  const disclosure =
    collapsible && href === undefined && !onOpen && children != null;
  const [expanded, setExpanded] = useState(false);
  const previewId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const content = (
    <>
      <span
        className="inline-flex shrink-0 text-uikit-muted"
        aria-hidden={thumbnail == null || undefined}
      >
        {thumbnail ?? icon ?? <FileText size={15} />}
      </span>
      <span className="min-w-0">
        {kind && (
          <span className="block font-uikit-mono text-uikit-11 text-uikit-muted">
            {kind}
          </span>
        )}
        <span className="block break-words font-medium">{title}</span>
        {description && (
          <span className="block break-words text-uikit-12 text-uikit-muted">
            {description}
          </span>
        )}
      </span>
    </>
  );
  const row =
    "flex min-h-8 w-full min-w-0 items-center gap-2 px-1.5 py-1 text-uikit-13 pointer-coarse:min-h-9";
  return (
    <div
      {...props}
      className={cn("min-w-0", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          disclosure &&
          expanded &&
          event.key === "Escape" &&
          !event.defaultPrevented
        ) {
          event.preventDefault();
          event.stopPropagation();
          setExpanded(false);
          trigger.current?.focus({ preventScroll: true });
        }
      }}
    >
      {safeHref ? (
        <a
          className={cn(row, chatItemStyle, "text-uikit-ink no-underline")}
          href={safeHref}
          target={target}
          rel={
            target === "_blank"
              ? [rel, "noopener", "noreferrer"].filter(Boolean).join(" ")
              : rel
          }
          onClick={(event) => {
            if (
              !event.defaultPrevented &&
              event.button === 0 &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey &&
              !event.altKey
            )
              onOpen?.();
          }}
        >
          {content}
        </a>
      ) : disclosure || (href === undefined && onOpen) ? (
        <button
          type="button"
          ref={disclosure ? trigger : undefined}
          className={cn(row, chatItemStyle)}
          aria-expanded={disclosure ? expanded : undefined}
          aria-controls={disclosure ? previewId : undefined}
          onClick={disclosure ? () => setExpanded(!expanded) : onOpen}
        >
          {content}
          {disclosure && (
            <ChevronRight
              size={13}
              aria-hidden="true"
              className={cn(
                "ms-auto shrink-0 text-uikit-muted motion-safe:transition-transform",
                expanded && "rotate-90",
              )}
            />
          )}
        </button>
      ) : (
        <div className={row}>{content}</div>
      )}
      {children != null && (
        <div
          id={disclosure ? previewId : undefined}
          hidden={disclosure && !expanded}
          className="min-w-0 px-1.5 pb-1.5 text-uikit-13 [overflow-wrap:anywhere]"
        >
          {(!disclosure || expanded) && children}
        </div>
      )}
    </div>
  );
}
export interface ChatDecisionProps extends Omit<
  ComponentProps<"section">,
  "title"
> {
  title: string;
  description?: string;
  status?:
    | "pending"
    | "allowed"
    | "denied"
    | "expired"
    | "cancelled"
    | "unknown";
  statusLabel?: string;
  readOnly?: boolean;
  allowLabel?: string;
  denyLabel?: string;
  allowDisabled?: boolean;
  denyDisabled?: boolean;
  disabled?: boolean;
  busy?: boolean;
  onAllow?: () => void;
  onDeny?: () => void;
}
const decisionLabels = {
  pending: "Awaiting approval",
  allowed: "Allowed",
  denied: "Denied",
  expired: "Expired",
  cancelled: "Cancelled",
  unknown: "Status unavailable",
};
export function ChatDecision({
  title,
  description,
  status = "pending",
  statusLabel,
  allowLabel = "Allow",
  denyLabel = "Deny",
  busy = false,
  disabled = false,
  allowDisabled = false,
  denyDisabled = false,
  readOnly,
  onAllow,
  onDeny,
  children,
  className,
  ...props
}: ChatDecisionProps) {
  const canDecide = status === "pending" && !readOnly;
  return (
    <section
      {...props}
      aria-label={title}
      aria-busy={busy || undefined}
      className={cn(
        "min-w-0 px-1.5 py-1.5 [overflow-wrap:anywhere]",
        className,
      )}
    >
      <p className="m-0 text-uikit-13 font-medium">{title}</p>
      {description && (
        <p className="my-1 text-uikit-12 text-uikit-muted">{description}</p>
      )}
      {children}
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span role="status" className="mr-auto text-uikit-12 text-uikit-muted">
          {statusLabel ?? decisionLabels[status]}
        </span>
        {canDecide && onDeny && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onDeny}
            disabled={disabled || busy || denyDisabled}
          >
            {denyLabel}
          </Button>
        )}
        {canDecide && onAllow && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onAllow}
            disabled={disabled || busy || allowDisabled}
          >
            {allowLabel}
          </Button>
        )}
      </div>
    </section>
  );
}
