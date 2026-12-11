import { ArrowUp, Check, ChevronDown, Square } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import { Button } from "../Button";
import { buttonStyle } from "./ActivityRow";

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
        inactive ? (
          <div inert>{children}</div>
        ) : (
          children
        )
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

export interface ChatComposerOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}
export interface ChatComposerChoiceProps {
  label: string;
  value: string;
  options: readonly ChatComposerOption[];
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}
/** A mode or capability selector. Choices occupy ordinary space inside the composer. */
export function ChatComposerChoice({
  label,
  value,
  options,
  onValueChange,
  disabled = false,
}: ChatComposerChoiceProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value);
  const available = !disabled && !!onValueChange && options.length > 0;
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  return (
    <div
      className={cn("min-w-0", open && available && "basis-full")}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <Button
        ref={trigger}
        variant="action"
        size="sm"
        type="button"
        aria-label={selected ? label + ", " + selected.label : label}
        aria-expanded={open && available}
        aria-controls={open && available ? id : undefined}
        disabled={!available}
        onClick={() => setOpen(!open)}
      >
        {selected?.label ?? label}
        <ChevronDown size={12} aria-hidden="true" />
      </Button>
      {open && available && (
        <div
          id={id}
          role="group"
          aria-label={label}
          className="my-1 flex min-w-0 flex-col border-l border-uikit-faint pl-2"
        >
          {options.map((option) => (
            <button
              type="button"
              key={option.value}
              aria-pressed={value === option.value}
              disabled={option.disabled}
              className={cn(
                "flex min-h-9 items-center gap-2 px-2 py-1 text-uikit-12",
                buttonStyle,
              )}
              onClick={() => {
                close();
                onValueChange(option.value);
              }}
            >
              {value === option.value && <Check size={12} aria-hidden="true" />}
              <span>
                {option.label}
                {option.description && (
                  <span className="block text-uikit-11 text-uikit-muted">
                    {option.description}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
