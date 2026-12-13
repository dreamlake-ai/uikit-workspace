import type { ReactNode } from "react";
import {
  ActivityDisclosure,
  ActivityRow,
  hasActivityContent,
} from "./ActivityRow";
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
  const result = hasActivityContent(children)
    ? children
    : item.detail?.trim()
      ? item.detail
      : null;
  if (onSelect || result == null)
    return <ActivityRow item={item} onSelect={onSelect} />;
  return (
    <ActivityDisclosure item={item}>
      <div className="whitespace-pre-wrap">{result}</div>
    </ActivityDisclosure>
  );
}
