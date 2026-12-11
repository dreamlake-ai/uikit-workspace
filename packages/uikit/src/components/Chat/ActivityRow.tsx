import {
  AlertCircle,
  Check,
  ChevronRight,
  Circle,
  CircleSlash,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Spinner } from "../Spinner";
import type { ChatActivityItem } from "./types";

export const statusText: Record<ChatActivityItem["status"], string> = {
  running: "Running",
  complete: "Complete",
  failed: "Failed",
  cancelled: "Cancelled",
  uncertain: "Uncertain",
  pending: "Pending",
  interrupted: "Interrupted",
};
export const staysVisible = (item: ChatActivityItem) =>
  item.status === "running" ||
  ["failed", "pending", "uncertain", "interrupted"].includes(item.status);
export const buttonStyle =
  "rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uikit-accent hover:bg-uikit-row-hover";

export function ActivityRow({
  item,
  onSelect,
  selected,
}: {
  item: ChatActivityItem;
  onSelect?: (item: ChatActivityItem, trigger: HTMLButtonElement) => void;
  selected?: boolean;
}) {
  const StatusIcon =
    item.status === "complete"
      ? Check
      : item.status === "cancelled"
        ? CircleSlash
        : staysVisible(item)
          ? AlertCircle
          : Circle;
  const contents = (
    <>
      {item.status === "running" ? (
        <Spinner aria-hidden="true" />
      ) : (
        <StatusIcon
          size={14}
          aria-hidden="true"
          className={cn(
            "shrink-0",
            item.status === "failed" && "text-uikit-danger",
          )}
        />
      )}
      <span className="min-w-0 break-words font-medium">{item.label}</span>
      <span className="shrink-0 text-uikit-12 text-uikit-muted">
        {item.status === "running" && item.progress
          ? item.progress
          : statusText[item.status]}
      </span>
      {onSelect && (
        <ChevronRight
          className="ml-auto shrink-0 text-uikit-muted"
          size={14}
          aria-hidden="true"
        />
      )}
    </>
  );
  const className = cn(
    "flex min-h-9 w-full min-w-0 items-center gap-2 px-2 py-1.5 text-uikit-13",
    "text-uikit-ink",
    selected && "bg-uikit-row-selected",
  );
  return onSelect ? (
    <button
      type="button"
      className={cn(className, buttonStyle)}
      aria-label={`${item.label}, ${statusText[item.status]}${item.status === "running" && item.progress ? `, ${item.progress}` : ""}`}
      aria-current={selected || undefined}
      onClick={(event) => onSelect(item, event.currentTarget)}
    >
      {contents}
    </button>
  ) : (
    <span className={className}>{contents}</span>
  );
}
