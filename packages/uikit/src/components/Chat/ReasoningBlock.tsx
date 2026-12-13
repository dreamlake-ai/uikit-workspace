import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { chatItemStyle } from "./chatItemStyles";
import { useDisclosureViewport } from "./ActivityRow";

export interface ReasoningBlockProps extends ComponentProps<"div"> {
  /** A short excerpt or a factual availability label supplied by the host. */
  summary: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Use inside a detail view that already has its own disclosure. */
  alwaysOpen?: boolean;
  /** Supply labels to keep the excerpt and its action on the same row. */
  toggleLabels?: { show: string; hide: string };
  detailLabel?: string;
  /** Brief status and availability notes remain visible while collapsed. */
  status?: ReactNode;
  note?: ReactNode;
}

export function ReasoningBlock({
  summary,
  open,
  defaultOpen = false,
  onOpenChange,
  alwaysOpen = false,
  toggleLabels,
  detailLabel = "Shared summary",
  status,
  note,
  children,
  className,
  onKeyDown,
  ...props
}: ReasoningBlockProps) {
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const expanded = alwaysOpen || (open ?? localOpen);
  const { button, detail, prepareChange } = useDisclosureViewport(expanded);
  const hasDetail = children != null;
  const canToggle = hasDetail && !alwaysOpen;
  const excerpt = (
    <span data-reasoning-preview="" className="min-w-0 truncate">
      {summary}
    </span>
  );

  return (
    <Collapsible
      {...props}
      className={cn(
        "min-w-0 shrink-0 text-uikit-12 text-uikit-muted",
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          event.key === "Escape" &&
          canToggle &&
          expanded &&
          !event.defaultPrevented
        ) {
          event.preventDefault();
          event.stopPropagation();
          button.current?.click();
        }
      }}
      open={expanded}
      onOpenChange={(next) => {
        prepareChange(next);
        if (open === undefined) setLocalOpen(next);
        onOpenChange?.(next);
      }}
    >
      {canToggle ? (
        <CollapsibleTrigger
          ref={button}
          aria-label={
            toggleLabels && (expanded ? toggleLabels.hide : toggleLabels.show)
          }
          className={cn(
            "flex min-h-6 max-w-full items-center gap-2 px-1.5 py-0.5 pointer-coarse:min-h-11",
            chatItemStyle,
          )}
        >
          {excerpt}
          {toggleLabels && (
            <span className="shrink-0 text-[10px] underline underline-offset-[3px]">
              {expanded ? toggleLabels.hide : toggleLabels.show}
            </span>
          )}
          {!toggleLabels && <CollapsibleChevron size={12} />}
        </CollapsibleTrigger>
      ) : (
        excerpt
      )}
      {status != null && (
        <div role="status" className="mt-1 text-uikit-12">
          {status}
        </div>
      )}
      {hasDetail && (
        <CollapsibleContent>
          {expanded && (
            <div
              ref={detail}
              role="region"
              aria-label={detailLabel}
              tabIndex={0}
              className="mt-1 max-h-64 min-w-0 overflow-auto overscroll-contain whitespace-pre-wrap border-l border-uikit-tree-guide pl-3 [overflow-wrap:anywhere] focus-visible:outline-1 focus-visible:outline-uikit-ink-50"
            >
              {children}
            </div>
          )}
        </CollapsibleContent>
      )}
      {note != null && <div className="mt-1 text-uikit-12">{note}</div>}
    </Collapsible>
  );
}
