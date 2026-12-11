import type { ReactNode } from "react";
import { X } from "lucide-react";
import { buttonStyle, statusText } from "./ActivityRow";
import type { ChatActivityItem } from "./types";

export function AgentDetails({
  item,
  onClose,
  children,
}: {
  item: ChatActivityItem;
  onClose?: () => void;
  children?: ReactNode;
}) {
  return (
    <section
      aria-label="Activity details"
      className="min-w-0 [overflow-wrap:anywhere]"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="m-0 text-uikit-12 capitalize text-uikit-muted">
            {item.kind} · {statusText[item.status]}
          </p>
          <h3 className="mt-1 text-uikit-17 font-semibold leading-tight">
            {item.label}
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            aria-label="Close details"
            className={`flex size-10 items-center justify-center ${buttonStyle}`}
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {item.detail && (
        <p className="my-3 whitespace-pre-wrap text-uikit-13">{item.detail}</p>
      )}
      {children}
    </section>
  );
}
