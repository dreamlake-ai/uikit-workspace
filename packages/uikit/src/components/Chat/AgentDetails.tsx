import { ChatHoverFallback } from "./ChatHoverSurface";
import { useId, type ReactNode } from "react";
import { ActivityRow, statusText } from "./ActivityRow";
import type { ChatActivityItem } from "./types";

export function AgentDetails({
  item,
  onClose,
  children,
  inline = false,
}: {
  item: ChatActivityItem;
  onClose?: () => void;
  children?: ReactNode;
  /** The containing disclosure already identifies this item. */
  inline?: boolean;
}) {
  const bodyId = useId();
  return (
    <ChatHoverFallback>
      <section
        aria-label="Activity details"
        className="min-w-0 text-uikit-12 [overflow-wrap:anywhere]"
        onKeyDown={(event) => {
          if (onClose && event.key === "Escape" && !event.defaultPrevented) {
            event.preventDefault();
            event.stopPropagation();
            onClose();
          }
        }}
      >
        {onClose ? (
          <ActivityRow
            item={item}
            expanded
            controls={bodyId}
            onSelect={() => onClose()}
          />
        ) : (
          <h3
            className={
              inline
                ? "sr-only"
                : "m-0 text-uikit-13 font-medium text-uikit-ink"
            }
          >
            {item.label}
          </h3>
        )}
        <div id={bodyId} className="space-y-1">
          {(!inline || (!item.detail && children == null)) && !onClose && (
            <p className="m-0 text-uikit-11 capitalize text-uikit-muted">
              {item.kind} · {statusText[item.status]}
            </p>
          )}
          {item.detail && (
            <p className="m-0 whitespace-pre-wrap">{item.detail}</p>
          )}
          {children}
        </div>
      </section>
    </ChatHoverFallback>
  );
}
