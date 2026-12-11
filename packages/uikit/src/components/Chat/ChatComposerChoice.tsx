import { ArrowLeft, Check, ChevronDown } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import { Button } from "../Button";
import { Spinner } from "../Spinner";
import { buttonStyle } from "./ActivityRow";

export interface ChatComposerOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: ReactNode;
}
export interface ChatComposerChoiceProps {
  label: string;
  value: string;
  options: readonly ChatComposerOption[];
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
  icon?: ReactNode;
  triggerLabel?: string;
  triggerTitle?: string;
  triggerClassName?: string;
  /** Visible name to keep a missing or unavailable choice recognizable. */
  valueLabel?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  description?: ReactNode;
  footer?: ReactNode;
  loading?: boolean | ReactNode;
  error?: ReactNode;
}
/** A mode or capability selector. Choices occupy ordinary space inside the composer. */
export function ChatComposerChoice({
  label,
  value,
  options,
  onValueChange,
  disabled = false,
  compact = false,
  icon,
  triggerLabel,
  triggerTitle,
  triggerClassName,
  valueLabel,
  open: controlledOpen,
  onOpenChange,
  description,
  footer,
  loading,
  error,
}: ChatComposerChoiceProps) {
  const [localOpen, setLocalOpen] = useState(false);
  const isOpen = controlledOpen ?? localOpen;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const focusWhenOpen = useRef<"first" | "last" | null>(null);
  const selected = options.find((option) => option.value === value);
  const interactive = !disabled && !!onValueChange;
  const visible = isOpen && interactive;
  function setOpen(next: boolean) {
    if (controlledOpen === undefined) setLocalOpen(next);
    if (next !== isOpen) onOpenChange?.(next);
  }
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function show(fallback: "first" | "last" = "first") {
    focusWhenOpen.current = fallback;
    setOpen(true);
  }
  useEffect(() => {
    if (!interactive && isOpen) {
      if (controlledOpen === undefined) setLocalOpen(false);
      onOpenChange?.(false);
    }
  }, [interactive, isOpen, controlledOpen, onOpenChange]);
  useLayoutEffect(() => {
    if (!visible || !focusWhenOpen.current) return;
    const rows = menu.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitemradio"]:not(:disabled)',
    );
    const current = menu.current?.querySelector<HTMLButtonElement>(
      '[aria-checked="true"]:not(:disabled)',
    );
    const target =
      current ??
      rows?.[focusWhenOpen.current === "first" ? 0 : rows.length - 1] ??
      back.current;
    target?.focus({ preventScroll: true });
    focusWhenOpen.current = null;
  }, [visible]);
  const iconContent = icon ?? selected?.icon;
  const name =
    triggerLabel ?? (selected ? label + ", " + selected.label : label);
  return (
    <div
      aria-label={label}
      className={cn("min-w-0", visible && "basis-full")}
      onKeyDown={(event) => {
        if (visible && !event.defaultPrevented && event.key === "Escape") {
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
        icon={compact}
        aria-label={name}
        title={triggerTitle ?? name}
        className={cn("enabled:hover:bg-uikit-ink-5!", triggerClassName)}
        aria-haspopup="menu"
        aria-expanded={visible}
        aria-controls={visible ? id : undefined}
        disabled={!interactive}
        onClick={() => {
          if (visible) close();
          else show();
        }}
        onKeyDown={(event) => {
          if (
            !visible &&
            (event.key === "ArrowDown" || event.key === "ArrowUp")
          ) {
            event.preventDefault();
            show(event.key === "ArrowDown" ? "first" : "last");
          }
        }}
      >
        {iconContent != null && (
          <span aria-hidden="true" className="inline-flex">
            {iconContent}
          </span>
        )}
        {!compact && (
          <span className="min-w-0 truncate">
            {valueLabel ?? selected?.label ?? label}
          </span>
        )}
        {(!compact || !iconContent) && (
          <ChevronDown size={12} aria-hidden="true" />
        )}
      </Button>
      {visible && (
        <section
          aria-label={label}
          className="my-1 min-w-0 border-l border-uikit-faint py-1 pl-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-1">
            <h3 className="m-0 px-2 text-uikit-12 font-medium">{label}</h3>
            <Button
              type="button"
              ref={back}
              variant="action"
              size="sm"
              aria-label={"Back from " + label}
              onClick={close}
              leftIcon={<ArrowLeft size={12} aria-hidden="true" />}
            >
              Back
            </Button>
          </div>
          {description != null && (
            <div className="px-2 py-1 text-uikit-12 text-uikit-muted">
              {description}
            </div>
          )}
          <div
            id={id}
            ref={menu}
            role="menu"
            aria-label={label}
            className="flex max-h-48 min-w-0 flex-col overflow-y-auto overscroll-contain"
            onKeyDown={(event) => {
              const delta =
                event.key === "ArrowDown"
                  ? 1
                  : event.key === "ArrowUp"
                    ? -1
                    : 0;
              if (!delta && event.key !== "Home" && event.key !== "End") return;
              const rows = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>(
                  '[role="menuitemradio"]:not(:disabled)',
                ),
              );
              const current = rows.indexOf(event.target as HTMLButtonElement);
              if (current < 0) return;
              event.preventDefault();
              event.stopPropagation();
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? rows.length - 1
                    : (current + delta + rows.length) % rows.length;
              rows[next].focus();
            }}
          >
            {options.map((option) => (
              <button
                type="button"
                key={option.value}
                role="menuitemradio"
                aria-label={option.label}
                aria-describedby={
                  option.description
                    ? id + "-" + option.value + "-description"
                    : undefined
                }
                aria-disabled={option.disabled || undefined}
                aria-checked={value === option.value}
                disabled={option.disabled}
                className={cn(
                  "flex min-h-9 min-w-0 items-center gap-2 px-2 py-1 text-uikit-12 disabled:opacity-50",
                  buttonStyle,
                )}
                onClick={() => {
                  close();
                  onValueChange?.(option.value);
                }}
              >
                {option.icon != null && (
                  <span aria-hidden="true" className="inline-flex shrink-0">
                    {option.icon}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{option.label}</span>
                  {option.description && (
                    <span
                      id={id + "-" + option.value + "-description"}
                      className="block text-uikit-11 text-uikit-muted"
                    >
                      {option.description}
                    </span>
                  )}
                </span>
                {value === option.value && (
                  <Check size={13} aria-hidden="true" className="shrink-0" />
                )}
              </button>
            ))}
          </div>
          {loading && (
            <div
              role="status"
              className="flex items-center gap-1.5 px-2 py-1 text-uikit-12 text-uikit-muted"
            >
              <Spinner aria-hidden="true" />
              {loading === true ? "Loading choices…" : loading}
            </div>
          )}
          {error != null && (
            <div
              role="status"
              className="px-2 py-1 text-uikit-12 text-uikit-danger"
            >
              {error}
            </div>
          )}
          {!options.length && !loading && !error && (
            <p className="m-0 px-2 py-1 text-uikit-12 text-uikit-muted">
              No choices available.
            </p>
          )}
          {footer != null && (
            <div className="min-w-0 px-2 py-1 text-uikit-12">{footer}</div>
          )}
        </section>
      )}
    </div>
  );
}
