import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../Button";
import { RequestStatus } from "./RequestStatus";
import { ChatHoverSurface } from "./ChatHoverSurface";
import { chatHoverItem } from "./chatItemStyles";
import type { ChatApprovalRequest, ChatDecisionStatus } from "./types";

type DecisionSource =
  | { request: ChatApprovalRequest; title?: never; status?: never }
  | { request?: never; title: string; status?: ChatDecisionStatus };

export type DecisionPresentationProps = Omit<
  ComponentProps<"section">,
  "title"
> &
  DecisionSource & {
    description?: string;
    /** Explain an unsuccessful submission while preserving its last confirmed status. */
    error?: string;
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
  };
const decisionLabels: Record<ChatDecisionStatus, string> = {
  pending: "Awaiting approval",
  allowed: "Allowed",
  "allowed-once": "Allowed once",
  unavailable: "Decision unavailable",
  failed: "Decision failed",
  denied: "Denied",
  expired: "Expired",
  cancelled: "Cancelled",
  unknown: "Status unavailable",
};
export function DecisionPresentation({
  title: legacyTitle,
  request,
  description,
  error,
  status: legacyStatus,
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
}: DecisionPresentationProps) {
  const title = request?.title ?? legacyTitle;
  const suppliedStatus =
    request === undefined ? (legacyStatus ?? "pending") : request?.status;
  const validRequest =
    request === undefined ||
    (request?.kind === "approval" &&
      typeof request.requestId === "string" &&
      request.requestId.trim() !== "");
  const status =
    validRequest &&
    typeof suppliedStatus === "string" &&
    Object.prototype.hasOwnProperty.call(decisionLabels, suppliedStatus)
      ? suppliedStatus
      : "unknown";
  const canDecide = status === "pending" && !readOnly;
  return (
    <section
      {...props}
      aria-label={title}
      aria-busy={busy || undefined}
      className={cn(
        "min-w-0 rounded-lg border border-uikit-faint p-3 [overflow-wrap:anywhere]",
        className,
      )}
    >
      <p className="m-0 text-uikit-13 font-medium">{title}</p>
      {description && (
        <p className="my-1 text-uikit-12 text-uikit-muted">{description}</p>
      )}
      {children}
      {error && (
        <p role="alert" className="my-1 text-uikit-12 text-uikit-danger">
          {error}
        </p>
      )}
      <ChatHoverSurface>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <RequestStatus
            title={title}
            label={
              statusLabel ??
              (readOnly && status === "pending"
                ? "Recorded as awaiting approval"
                : decisionLabels[status])
            }
            className="text-uikit-12 text-uikit-muted"
          />
          {canDecide && onAllow && (
            <Button
              type="button"
              size="sm"
              variant="action"
              data-chat-request-action=""
              className={chatHoverItem}
              onClick={onAllow}
              disabled={disabled || busy || allowDisabled}
            >
              {allowLabel}
            </Button>
          )}
          {canDecide && onDeny && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-chat-request-action=""
              className={chatHoverItem}
              onClick={onDeny}
              disabled={disabled || busy || denyDisabled}
            >
              {denyLabel}
            </Button>
          )}
        </div>
      </ChatHoverSurface>
    </section>
  );
}

export type ChatApprovalProps = Omit<
  Extract<DecisionPresentationProps, { request: ChatApprovalRequest }>,
  "title" | "status"
>;

export function ChatApproval(props: ChatApprovalProps) {
  return <DecisionPresentation {...props} />;
}
