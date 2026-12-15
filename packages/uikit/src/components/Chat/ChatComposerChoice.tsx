import { ChatHoverSurface, ChatHoverFallback } from "./ChatHoverSurface";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import { Button } from "../Button";
import { Spinner } from "../Spinner";
import { moveChatListFocus } from "./moveChatListFocus";
import { ChatAnchoredPopup, ChatControlsEnabled } from "./ChatAnchoredPopup";
import { chatItemStyle, chatHoverItem } from "./chatItemStyles";

export interface ChatComposerOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: ReactNode;
  /** Replace this list with a dependent choice, without committing or closing. */
  onAdvance?: () => void;
}
export interface ChatComposerChoiceProps {
  label: string;
  value: string;
  options: readonly ChatComposerOption[];
  onValueChange?: (value: string) => void;
  /** Return to the previous list in the same popup. */
  onBack?: () => void;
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
/** A mode or capability selector. The menu is anchored to its original control. */
export function ChatComposerChoice({
  label,
  value,
  options,
  onValueChange,
  onBack,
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
  const focusWhenOpen = useRef<"first" | "last" | null>(null);
  const parentValue = useRef<string | null>(null);
  const selected = options.find((option) => option.value === value);
  const enabled = useContext(ChatControlsEnabled);
  const interactive = enabled && !disabled && !!onValueChange;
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
  function focusSelection() {
    if (!focusWhenOpen.current) return;
    const rows = menu.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitemradio"]:not(:disabled)',
    );
    const current = menu.current?.querySelector<HTMLButtonElement>(
      '[aria-checked="true"]:not(:disabled)',
    );
    const previous =
      !onBack && parentValue.current !== null
        ? Array.from(rows ?? []).find(
            (row) => row.value === parentValue.current,
          )
        : undefined;
    const target =
      previous ??
      current ??
      rows?.[focusWhenOpen.current === "first" ? 0 : rows.length - 1] ??
      trigger.current;
    if (!onBack) parentValue.current = null;
    if (menu.current?.parentElement) menu.current.parentElement.scrollTop = 0;
    target?.focus({ preventScroll: true });
    // The popup height is constrained after placement. Reveal a previously
    // selected row without scrolling the transcript or the page beneath it.
    if (target && target !== trigger.current) {
      requestAnimationFrame(() => {
        const viewport = menu.current?.parentElement;
        if (!viewport || target.ownerDocument.activeElement !== target) return;
        const row = target.getBoundingClientRect();
        const bounds = viewport.getBoundingClientRect();
        if (row.bottom > bounds.bottom)
          viewport.scrollTop += row.bottom - bounds.bottom + 4;
      });
    }
    if (rows?.length || !loading) focusWhenOpen.current = null;
  }
  // The portal stays mounted between steps. Focus the checked option on entry
  // and the row that opened this step when navigating back.
  const inStep = !!onBack;
  const stepped = inStep || options.some((option) => option.onAdvance);
  const previousStep = useRef(inStep);
  const lastValue = useRef(value);
  useLayoutEffect(() => {
    const changed = previousStep.current !== inStep;
    const restored = inStep && lastValue.current !== value;
    previousStep.current = inStep;
    lastValue.current = value;
    if (!visible) {
      parentValue.current = null;
      return;
    }
    if (changed || restored || (menu.current && focusWhenOpen.current)) {
      focusWhenOpen.current ??= "first";
      focusSelection();
    }
  });
  const iconContent = icon ?? selected?.icon;
  const name =
    triggerLabel ?? (selected ? label + ", " + selected.label : label);
  return (
    <div
      aria-label={label}
      data-chat-choice=""
      className="relative inline-flex min-w-0"
      onKeyDown={(event) => {
        if (visible && !event.defaultPrevented && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <ChatHoverFallback>
        <Button
          ref={trigger}
          variant="action"
          size="sm"
          type="button"
          icon={compact}
          aria-label={name}
          title={triggerTitle ?? name}
          className={cn(
            chatHoverItem,
            "aria-expanded:opacity-100 pointer-coarse:min-h-9",
            triggerClassName,
          )}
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
      </ChatHoverFallback>
      {visible && (
        <ChatAnchoredPopup
          showArrow={!stepped}
          allowOverlap={stepped}
          anchor={trigger}
          placement={stepped ? "top" : compact ? "top-start" : "bottom-start"}
          onReady={focusSelection}
          onDismiss={() => setOpen(false)}
          onKeyDown={(event) => {
            if (
              onBack &&
              (event.key === "Escape" || event.key === "ArrowLeft")
            ) {
              event.stopPropagation();
              event.preventDefault();
              onBack();
            }
          }}
          aria-label={label}
          className={stepped ? "w-72 border border-uikit-faint" : "w-72"}
          contentClassName="p-1.5"
        >
          {onBack ? (
            <button
              type="button"
              aria-label="Back"
              title="Back"
              onClick={onBack}
              className="sticky -top-1.5 z-10 flex min-h-8 w-full items-center gap-1.5 rounded-md bg-uikit-panel px-2 py-1.5 text-start text-uikit-12 font-medium hover:text-uikit-accent focus-visible:outline-uikit-accent"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span className="min-w-0 truncate">{label}</span>
            </button>
          ) : (
            <h3 className="m-0 px-2 py-1.5 text-uikit-11 font-medium text-uikit-muted">
              {label}
            </h3>
          )}
          {description != null && (
            <div
              id={id + "-description"}
              className="px-2 py-1 text-uikit-12 text-uikit-muted"
            >
              {description}
            </div>
          )}
          <ChatHoverSurface>
            <div
              id={id}
              ref={menu}
              role="menu"
              aria-describedby={
                description != null ? id + "-description" : undefined
              }
              aria-label={label}
              className="flex min-w-0 flex-col"
              onKeyDown={(event) =>
                moveChatListFocus(event, '[role="menuitemradio"]')
              }
            >
              {options.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  value={option.value}
                  aria-haspopup={option.onAdvance ? "menu" : undefined}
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
                    "flex min-h-8 min-w-0 items-start gap-2.5 p-2 text-uikit-12 aria-checked:font-medium disabled:opacity-50 pointer-coarse:min-h-9",
                    chatItemStyle,
                    stepped && "aria-checked:bg-uikit-ink-5",
                  )}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowRight" && option.onAdvance) {
                      event.preventDefault();
                      event.stopPropagation();
                      event.currentTarget.click();
                    }
                  }}
                  onClick={() => {
                    if (option.onAdvance) {
                      parentValue.current = option.value;
                      option.onAdvance();
                      return;
                    }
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
                        className="mt-0.5 block text-uikit-11 leading-4 text-uikit-muted"
                      >
                        {option.description}
                      </span>
                    )}
                  </span>
                  {value === option.value && (
                    <Check
                      size={13}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0"
                    />
                  )}
                  {option.onAdvance && (
                    <ChevronRight
                      size={13}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-uikit-muted"
                    />
                  )}
                </button>
              ))}
            </div>
          </ChatHoverSurface>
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
            <div className="mx-2 mt-2 mb-1 min-w-0 border-t border-uikit-faint pt-2 text-uikit-11 leading-4 text-uikit-muted">
              {footer}
            </div>
          )}
        </ChatAnchoredPopup>
      )}
    </div>
  );
}
