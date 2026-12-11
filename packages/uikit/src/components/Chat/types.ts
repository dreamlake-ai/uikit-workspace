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
