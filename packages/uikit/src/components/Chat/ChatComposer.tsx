import {
  CornerDownLeft,
  ListPlus,
  Check,
  ChevronDown,
  Square,
} from "lucide-react";
import {
  useId,
  useLayoutEffect,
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
  onQueue?: () => void;
  status?: "idle" | "submitting" | "streaming";
  maxLength?: number;
  beforeInput?: ReactNode;
  overlays?: ReactNode;
  menus?: ReactNode;
  footer?: ReactNode;
  sendLabel?: string;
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
  status = busy ? "streaming" : "idle",
  onQueue,
  maxLength = 8000,
  beforeInput,
  overlays,
  menus,
  footer,
  sendLabel = "Send message",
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
  const input = useRef<HTMLTextAreaElement>(null);
  const prefix = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = input.current,
      label = prefix.current;
    if (!element) return;
    if (!label) {
      element.style.textIndent = "";
      return;
    }
    const align = () => {
      element.style.textIndent = `${label.getBoundingClientRect().width + 6}px`;
    };
    align();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(align);
    observer.observe(label);
    return () => observer.disconnect();
  }, [context]);
  useLayoutEffect(() => {
    const node = input.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(240, Math.max(84, node.scrollHeight))}px`;
  }, [value]);
  const custom = children != null;
  const saved = !custom && value == null;
  const inactive = disabled || readOnly || saved;
  const editable = !inactive && !!onValueChange;
  const pending = status !== "idle";
  const submit = !inactive && canSend && (pending ? onQueue : onSend);
  const click = submit || (!inactive && pending ? onStop : undefined);
  const actionLabel = pending
    ? submit
      ? "Queue message"
      : "Stop response"
    : sendLabel;
  const inputPlaceholder =
    placeholder ??
    (saved ? "Saved conversation · read only" : "Write a message…");
  return (
    <fieldset
      disabled={inactive}
      aria-label={saved || readOnly ? "Read-only composer" : "Message composer"}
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
        <div className="composer-root flex min-h-0 min-w-0 shrink justify-center px-[11px] pb-[11px] pt-1">
          {overlays}
          <div
            data-composer-shell=""
            className="flex min-h-0 w-full min-w-0 flex-col gap-1.5"
          >
            {beforeInput}
            <div className="relative min-w-0 rounded-xl bg-uikit-ink-5 px-[14px] pb-2.5 pt-3 text-uikit-ink">
              {toolbar != null && (
                <div
                  role="group"
                  aria-label="Composer tools"
                  className="mb-2 flex min-w-0 flex-wrap items-center gap-1.5"
                >
                  {toolbar}
                </div>
              )}
              {attachments != null && (
                <div
                  role="group"
                  aria-label="Attachments"
                  className="mb-2 flex flex-wrap gap-1"
                >
                  {attachments}
                </div>
              )}
              {context != null && (
                <span
                  ref={prefix}
                  className="pointer-events-auto absolute z-[2] max-w-[45%] truncate rounded bg-uikit-faint px-0.5 font-uikit-ui text-uikit-13 leading-[1.55] text-uikit-muted"
                >
                  {context}
                </span>
              )}
              <textarea
                ref={input}
                aria-label="Message"
                data-composer=""
                rows={4}
                value={value ?? ""}
                placeholder={inputPlaceholder}
                disabled={inactive}
                readOnly={!editable}
                maxLength={maxLength}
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
                  event.preventDefault();
                  if (submit) submit();
                }}
                className="relative block max-h-60 w-full resize-none overflow-y-auto border-0 bg-transparent p-0 font-uikit-ui text-uikit-13 leading-[1.55] text-uikit-ink placeholder:text-uikit-muted focus-visible:outline-1 focus-visible:outline-uikit-accent"
              />
              {menus}
              <div className="mt-0.5 flex min-w-0 items-center justify-between gap-1">
                <div className="flex min-w-0 items-center gap-2">{actions}</div>
                <span
                  data-chat-composer-status=""
                  role="status"
                  className="min-w-0 flex-1 truncate pe-2 text-end font-mono text-[10px] text-uikit-muted"
                >
                  {status === "streaming"
                    ? "Responding…"
                    : status === "submitting"
                      ? "Thinking…"
                      : ""}
                </span>
                <button
                  type="button"
                  aria-label={actionLabel}
                  title={actionLabel}
                  disabled={!click}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-transparent text-uikit-muted hover:bg-uikit-faint focus-visible:outline-2 focus-visible:outline-current disabled:opacity-35"
                  onClick={click || undefined}
                >
                  {pending ? (
                    submit ? (
                      <ListPlus size={14} />
                    ) : (
                      <Square size={12} />
                    )
                  ) : (
                    <CornerDownLeft size={14} />
                  )}
                </button>
              </div>
            </div>
            {footer}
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
