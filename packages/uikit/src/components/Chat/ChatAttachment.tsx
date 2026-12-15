import { ChatAnchoredPopup } from "./ChatAnchoredPopup";
import { ChatHoverSurface } from "./ChatHoverSurface";
import { Paperclip, X } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { chatItemStyle } from "./chatItemStyles";

export interface ChatAttachmentProps {
  label: string;
  kind?: string;
  icon?: ReactNode;
  thumbnail?: ReactNode;
  children?: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}
export function ChatAttachment({
  label,
  kind,
  icon,
  thumbnail,
  children,
  onRemove,
  removeLabel,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  readOnly = false,
}: ChatAttachmentProps) {
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const previewId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const hasPreview = children != null;
  const open = hasPreview && !disabled && (controlledOpen ?? localOpen);
  function toggle(next: boolean, restoreFocus = true) {
    if (controlledOpen === undefined) setLocalOpen(next);
    onOpenChange?.(next);
    if (!next && restoreFocus) trigger.current?.focus({ preventScroll: true });
  }
  const content = (
    <>
      <span aria-hidden="true" className="inline-flex shrink-0">
        {thumbnail ?? icon ?? <Paperclip size={12} />}
      </span>
      {kind && (
        <span className="shrink-0 font-uikit-mono text-[10px] uppercase text-uikit-muted">
          {kind}
        </span>
      )}
      <span className="min-w-0 truncate">{label}</span>
    </>
  );
  const chip =
    "inline-flex min-h-7 min-w-0 items-center gap-1 px-1.5 text-uikit-12 pointer-coarse:min-h-9";
  return (
    <div
      data-chat-attachment=""
      onKeyDown={(e) => {
        if (open && e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          e.stopPropagation();
          toggle(false);
        }
      }}
      className="flex min-w-0 max-w-full flex-col items-start"
    >
      <ChatHoverSurface>
        <div className="inline-flex max-w-full items-center rounded-md bg-uikit-ink-5">
          {hasPreview ? (
            <button
              type="button"
              ref={trigger}
              disabled={disabled}
              aria-label={"Preview " + label}
              aria-expanded={open}
              aria-controls={open ? previewId : undefined}
              className={cn(
                chip,
                chatItemStyle,
                "aria-expanded:bg-uikit-ink-5",
              )}
              onClick={() => toggle(!open)}
            >
              {content}
            </button>
          ) : (
            <span className={chip}>{content}</span>
          )}
          {onRemove && !readOnly && (
            <button
              type="button"
              aria-label={removeLabel ?? "Remove " + label}
              disabled={disabled}
              className={cn(
                "inline-flex size-7 shrink-0 items-center justify-center text-uikit-muted pointer-coarse:size-9",
                chatItemStyle,
              )}
              onClick={onRemove}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      </ChatHoverSurface>
      {open && (
        <ChatAnchoredPopup
          anchor={trigger}
          placement="top-end"
          onDismiss={() => toggle(false, false)}
          className="w-max"
        >
          <section
            id={previewId}
            aria-label={label + " preview"}
            className="min-w-0 max-w-full px-2 py-2 text-start text-uikit-12"
          >
            <div className="min-w-0 [overflow-wrap:anywhere]">{children}</div>
          </section>
        </ChatAnchoredPopup>
      )}
    </div>
  );
}
