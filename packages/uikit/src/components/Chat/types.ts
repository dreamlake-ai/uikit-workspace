/** One public observation. IDs and links belong to one conversation. */
export interface ChatActivityItem {
  id: string;
  kind: "agent" | "tool" | "summary" | "approval" | "error";
  label: string;
  status:
    | "running"
    | "complete"
    | "failed"
    | "cancelled"
    | "uncertain"
    | "pending"
    | "interrupted";
  parentId?: string;
  detail?: string;
  progress?: string;
}

/** Public facts about a request. The host owns permission checks and response callbacks. */
export type ChatDecisionStatus =
  | "pending"
  | "allowed"
  | "allowed-once"
  | "denied"
  | "expired"
  | "cancelled"
  | "failed"
  | "unavailable"
  | "unknown";
export type ChatInputRequestStatus =
  | "pending"
  | "continued"
  | "answered"
  | "expired"
  | "cancelled"
  | "failed"
  | "unknown";

interface ChatRequestIdentity {
  /** Stable within the source session and turn. A linked tool has a separate call ID. */
  requestId: string;
  title: string;
  callId?: string;
}
export interface ChatApprovalRequest extends ChatRequestIdentity {
  kind: "approval";
  status: ChatDecisionStatus;
}
export interface ChatRequestChoice {
  description?: string;
  id: string;
  label: string;
}
export interface ChatInformationRequest extends ChatRequestIdentity {
  kind: "input";
  /** The source’s item ID when a single call asks several questions. */
  questionId?: string;
  status: ChatInputRequestStatus;
  input:
    | { kind: "text" }
    | {
        kind: "choice";
        choices: readonly ChatRequestChoice[];
        multiple?: boolean;
        allowText?: boolean;
      };
}
export type ChatRequestView = ChatApprovalRequest | ChatInformationRequest;
/** A transient response passed only to the live host. */
export interface ChatInputAnswer {
  choiceIds: string[];
  text?: string;
}
