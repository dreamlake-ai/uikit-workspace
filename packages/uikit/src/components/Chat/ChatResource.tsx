import { ChatLink } from "./ChatLink";
import { ChevronRight, FileText } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import { ChatHoverSurface } from "./ChatHoverSurface";
import { chatItemStyle } from "./chatItemStyles";
import { chatResourceHref } from "./chatResourceHref";
import { chatResourceStyles as slots } from "./chatResourceStyles";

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
  /** Sibling actions, never nested inside the primary link or disclosure. */
  actions?: ReactNode;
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
  actions,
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
      <span className={slots.icon} aria-hidden={thumbnail == null || undefined}>
        {thumbnail ?? icon ?? <FileText size={15} />}
      </span>
      <span className={slots.content}>
        <span className={slots.title}>{title}</span>
        {kind && <span className={slots.meta}>{kind}</span>}
        {description && (
          <span className="block break-words text-uikit-12 text-uikit-muted">
            {description}
          </span>
        )}
      </span>
    </>
  );
  const row = slots.link;
  return (
    <ChatHoverSurface>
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
        <div className={slots.root}>
          {safeHref ? (
            <ChatLink
              kind="resource"
              className={cn(row, chatItemStyle, "text-uikit-ink no-underline")}
              href={safeHref}
              target={target}
              rel={rel}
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
            </ChatLink>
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
          {actions != null && <span className={slots.actions}>{actions}</span>}
        </div>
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
    </ChatHoverSurface>
  );
}
/** @deprecated Use ChatApproval with a scoped approval record. */
export {
  DecisionPresentation as ChatDecision,
  type DecisionPresentationProps as ChatDecisionProps,
} from "./ChatApproval";
