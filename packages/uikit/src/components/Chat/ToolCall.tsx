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
}: {
  item: ChatActivityItem;
  onSelect?: (item: ChatActivityItem) => void;
}) {
  const [open, setOpen] = useState(false);
  if (onSelect || !item.detail)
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
        {item.detail}
      </CollapsibleContent>
    </Collapsible>
  );
}

export function ReasoningBlock({
  summary,
  children,
}: {
  summary: string;
  children?: ReactNode;
}) {
  if (!children)
    return <p className="m-0 text-uikit-13 text-uikit-muted">{summary}</p>;
  return (
    <Collapsible>
      <CollapsibleTrigger
        className={`flex min-h-9 items-center gap-2 px-2 text-uikit-13 ${buttonStyle}`}
      >
        {summary}
        <CollapsibleChevron size={14} />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-l border-uikit-tree-guide pl-3 text-uikit-13 [overflow-wrap:anywhere]">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
