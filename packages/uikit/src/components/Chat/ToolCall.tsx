import { useState, type ReactNode } from "react";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { ActivityRow, buttonStyle } from "./ActivityRow";
import type { ChatActivityItem } from "./types";

export function ToolCall({
  item,
  onSelect,
  children,
}: {
  item: ChatActivityItem;
  /** Present an explicitly supplied public result inside the disclosure. */
  children?: ReactNode;
  onSelect?: (item: ChatActivityItem) => void;
}) {
  const [open, setOpen] = useState(false);
  if (onSelect || (!item.detail && children == null))
    return <ActivityRow item={item} onSelect={onSelect} />;
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className={`flex w-full items-center pr-2 ${buttonStyle}`}
      >
        <ActivityRow item={item} />
        <CollapsibleChevron size={14} />
      </CollapsibleTrigger>
      <CollapsibleContent className="ml-4 whitespace-pre-wrap border-l border-uikit-tree-guide py-1 pl-3 text-uikit-13 [overflow-wrap:anywhere]">
        {children ?? item.detail}
      </CollapsibleContent>
    </Collapsible>
  );
}
