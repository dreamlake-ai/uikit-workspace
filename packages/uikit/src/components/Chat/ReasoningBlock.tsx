import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { buttonStyle } from "./ActivityRow";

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
  ...props
}: ReasoningBlockProps) {
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const expanded = alwaysOpen || (open ?? localOpen);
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
        "min-w-0 shrink-0 text-uikit-13 text-uikit-muted",
        className,
      )}
      open={expanded}
      onOpenChange={(next) => {
        if (open === undefined) setLocalOpen(next);
        onOpenChange?.(next);
      }}
    >
      <div className="flex min-w-0 items-baseline gap-2">
        {canToggle && !toggleLabels ? (
          <CollapsibleTrigger
            className={cn(
              "flex min-h-9 min-w-0 items-center gap-2 px-2",
              buttonStyle,
            )}
          >
            {excerpt}
            <CollapsibleChevron size={14} />
          </CollapsibleTrigger>
        ) : (
          <>
            {excerpt}
            {canToggle && toggleLabels && (
              <CollapsibleTrigger
                className={cn(
                  "shrink-0 whitespace-nowrap py-1 text-uikit-11 underline underline-offset-2",
                  buttonStyle,
                )}
              >
                {expanded ? toggleLabels.hide : toggleLabels.show}
              </CollapsibleTrigger>
            )}
          </>
        )}
      </div>
      {status != null && (
        <div role="status" className="mt-1 text-uikit-12">
          {status}
        </div>
      )}
      {hasDetail && (
        <CollapsibleContent>
          {expanded && (
            <div
              role="region"
              aria-label={detailLabel}
              tabIndex={0}
              className="mt-1 max-h-64 min-w-0 overflow-auto overscroll-contain whitespace-pre-wrap border-l border-uikit-tree-guide pl-3 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-uikit-accent"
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
