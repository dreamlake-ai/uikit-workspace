import { FileText } from "lucide-react";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../Button";
import { buttonStyle } from "./ActivityRow";

export interface ChatResourceProps extends Omit<
  ComponentProps<"div">,
  "title"
> {
  title: string;
  description?: string;
  icon?: ReactNode;
  onOpen?: () => void;
}
/** A file, Memo, Artifact or other referenced result. The host supplies authorized preview content. */
export function ChatResource({
  title,
  description,
  icon,
  onOpen,
  children,
  className,
  ...props
}: ChatResourceProps) {
  const content = (
    <>
      <span
        className="inline-flex shrink-0 text-uikit-muted"
        aria-hidden="true"
      >
        {icon ?? <FileText size={15} />}
      </span>
      <span className="min-w-0">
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
    "flex min-h-9 min-w-0 items-center gap-2 px-2 py-1.5 text-uikit-13";
  return (
    <div
      {...props}
      className={cn("min-w-0 rounded-lg border border-uikit-faint", className)}
    >
      {onOpen ? (
        <button type="button" className={cn(row, buttonStyle)} onClick={onOpen}>
          {content}
        </button>
      ) : (
        <div className={row}>{content}</div>
      )}
      {children != null && (
        <div className="min-w-0 px-2 pb-2 text-uikit-13 [overflow-wrap:anywhere]">
          {children}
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
  status?: "pending" | "allowed" | "denied" | "expired" | "cancelled";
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
};
export function ChatDecision({
  title,
  description,
  status = "pending",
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
        "min-w-0 rounded-lg border border-uikit-faint px-3 py-2 [overflow-wrap:anywhere]",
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
          {decisionLabels[status]}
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
