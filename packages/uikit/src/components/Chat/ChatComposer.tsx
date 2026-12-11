import { ArrowUp, Square } from "lucide-react";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../Button";

export interface ChatComposerProps extends Omit<
  ComponentProps<"fieldset">,
  "onChange" | "onSubmit"
> {
  readOnly?: boolean;
  value?: string;
  onValueChange?: (value: string) => void;
  onSend?: () => void;
  onStop?: () => void;
  busy?: boolean;
  /** Use this override when an attachment alone can be sent. */
  canSend?: boolean;
  placeholder?: string;
  context?: ReactNode;
  attachments?: ReactNode;
  toolbar?: ReactNode;
  actions?: ReactNode;
}
export function ChatComposer({
  children,
  readOnly = false,
  disabled = false,
  value,
  onValueChange,
  onSend,
  onStop,
  busy = false,
  canSend = !!value?.trim(),
  placeholder,
  toolbar,
  actions,
  attachments,
  context,
  className,
  ...props
}: ChatComposerProps) {
  const composing = useRef(false);
  const custom = children != null;
  const saved = readOnly || (!custom && value == null);
  const inactive = disabled || saved;
  const editable = !inactive && !!onValueChange;
  const send = !inactive && !busy && canSend && onSend;
  const inputPlaceholder =
    placeholder ??
    (saved ? "Saved conversation · read only" : "Write a message…");
  return (
    <fieldset
      disabled={inactive}
      aria-label={saved ? "Read-only composer" : "Message composer"}
      className={cn("m-0 min-w-0 border-0 p-0", className)}
      {...props}
    >
      {custom ? (
        <div className="contents" inert={inactive}>
          {children}
        </div>
      ) : saved ? (
        <textarea
          aria-label={inputPlaceholder}
          placeholder={inputPlaceholder}
          value=""
          readOnly
          disabled
          rows={1}
          className="block min-h-10 w-full resize-none rounded-md border border-uikit-faint bg-uikit-bg px-3 py-2 font-uikit-ui text-uikit-13 text-uikit-muted"
        />
      ) : (
        <div className="mx-2.5 mb-2.5 min-w-0 rounded-xl bg-uikit-ink-5 px-[18px] pb-2 pt-3 text-uikit-ink">
          {toolbar != null && (
            <div
              role="group"
              aria-label="Composer tools"
              className="mb-2 flex min-w-0 flex-wrap items-center gap-1"
            >
              {toolbar}
            </div>
          )}
          {attachments != null && (
            <div
              aria-label="Attachments"
              role="group"
              className="mb-2 flex min-w-0 flex-wrap gap-1"
            >
              {attachments}
            </div>
          )}
          <div className="flex min-w-0 items-start gap-2">
            {context != null && (
              <div className="max-w-1/2 truncate pt-1.5 text-uikit-13 text-uikit-muted">
                {context}
              </div>
            )}
            <textarea
              aria-label="Message"
              placeholder={inputPlaceholder}
              value={value ?? ""}
              readOnly={!editable}
              rows={2}
              onChange={(event) => {
                if (editable) onValueChange(event.currentTarget.value);
              }}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={() => {
                composing.current = false;
              }}
              onKeyDown={(event) => {
                if (
                  event.key !== "Enter" ||
                  event.shiftKey ||
                  event.defaultPrevented ||
                  composing.current ||
                  event.nativeEvent.isComposing ||
                  event.nativeEvent.keyCode === 229 ||
                  !editable
                )
                  return;
                if (send) {
                  event.preventDefault();
                  send();
                }
              }}
              className="block max-h-48 min-h-12 min-w-0 flex-1 resize-y rounded bg-transparent py-1.5 font-uikit-ui text-base text-uikit-ink placeholder:text-uikit-muted focus-visible:outline-2 focus-visible:outline-uikit-accent md:text-uikit-14"
            />
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-end gap-1">
            {actions}
            {busy
              ? onStop && (
                  <Button
                    variant="action"
                    size="sm"
                    type="button"
                    icon
                    aria-label="Stop response"
                    onClick={onStop}
                  >
                    <Square size={14} aria-hidden="true" />
                  </Button>
                )
              : onSend && (
                  <Button
                    variant="action"
                    size="sm"
                    type="button"
                    icon
                    aria-label="Send message"
                    disabled={!send}
                    onClick={() => {
                      if (send) send();
                    }}
                  >
                    <ArrowUp size={15} aria-hidden="true" />
                  </Button>
                )}
          </div>
        </div>
      )}
    </fieldset>
  );
}
