import type { ReactNode } from "react";
import { ActivityDisclosure, ActivityRow } from "./ActivityRow";
import type { ChatActivityItem } from "./types";

export function ToolCall({
  item,
  onSelect,
  children,
}: {
  item: ChatActivityItem;
  /** An explicitly supplied public result appears beneath its call. */
  children?: ReactNode;
  onSelect?: (item: ChatActivityItem) => void;
}) {
  if (onSelect || (item.detail == null && children == null))
    return <ActivityRow item={item} onSelect={onSelect} />;
  return (
    <ActivityDisclosure item={item}>
      <div className="whitespace-pre-wrap">{children ?? item.detail}</div>
    </ActivityDisclosure>
  );
}
