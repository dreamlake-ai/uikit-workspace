import { useIframeDismiss } from "../../lib/useOutsideDismiss";
import {
  useLayoutEffect,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FloatingFocusManager,
  FloatingList,
  FloatingPortal,
  autoUpdate,
  arrow as arrowMiddleware,
  flip,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useHover,
  useInteractions,
  useListItem,
  useListNavigation,
  useRole,
  safePolygon,
} from "@floating-ui/react";
import { cn } from "../../lib/utils";
import { useHoverSlider } from "../../lib/useHoverSlider";
import {
  type LegacyOverlayContentProps,
  stripLegacyOverlayProps,
} from "../../lib/legacy-overlay-props";
import { unfoldFrom } from "../../lib/unfold";
import { usePanelPresence } from "../../lib/usePanelPresence";
import { useComposedRef } from "../../lib/useModalPresence";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

interface MenuContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  refs: ReturnType<typeof useFloating>["refs"];
  floatingStyles: ReturnType<typeof useFloating>["floatingStyles"];
  context: ReturnType<typeof useFloating>["context"];
  getReferenceProps: (p?: Record<string, unknown>) => Record<string, unknown>;
  getFloatingProps: (p?: Record<string, unknown>) => Record<string, unknown>;
  getItemProps: (p?: Record<string, unknown>) => Record<string, unknown>;
  activeIndex: number | null;
  elementsRef: React.MutableRefObject<Array<HTMLElement | null>>;
  arrow: boolean;
  arrowRef: React.RefObject<HTMLSpanElement | null>;
}
const MenuContext = createContext<MenuContextValue | null>(null);
function useMenuContext(name: string) {
  const c = useContext(MenuContext);
  if (!c) throw new Error(`<${name}> must be used inside <DropdownMenu>`);
  return c;
}

export interface DropdownMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  /** Show a trigger-facing wedge that follows the resolved placement. Default
   *  true, like Menu, Popover and Tooltip; pass false for a bare panel. */
  arrow?: boolean;
  children: ReactNode;
}

function useMenuFloating(
  controlledOpen: boolean | undefined,
  defaultOpen: boolean,
  onOpenChange: ((o: boolean) => void) | undefined,
  side: Side,
  align: Align,
  sideOffset: number,
  isSubmenu: boolean,
  arrow = true,
) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolled;
  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolled(next);
    onOpenChange?.(next);
  };
  const placement = (align === "center" ? side : `${side}-${align}`) as Side;

  const elementsRef = useRef<Array<HTMLElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const arrowRef = useRef<HTMLSpanElement>(null);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement,
    // Position via top/left, not transform — the menu's `uikit-panel-in`
    // entrance animation owns `transform` (which would otherwise clobber
    // floating-ui's transform-based positioning).
    transform: false,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(sideOffset + (arrow ? 4 : 0)),
      flip({ padding: 8 }),
      // A submenu may fit on neither side on mobile; keep it inside the viewport.
      shift({ padding: 8, crossAxis: isSubmenu }),
      ...(arrow ? [arrowMiddleware({ element: arrowRef, padding: 16 })] : []),
    ],
  });

  const click = useClick(context, {
    event: "mousedown",
    toggle: !isSubmenu,
    ignoreMouse: isSubmenu,
  });
  const hover = useHover(context, {
    enabled: isSubmenu,
    delay: { open: 60 },
    handleClose: safePolygon({ blockPointerEvents: true }),
  });
  useIframeDismiss(open, [refs.domReference, refs.floating], () => setOpen(false));
  const dismiss = useDismiss(context, { capture: { outsidePress: true } });
  const role = useRole(context, { role: "menu" });
  const listNav = useListNavigation(context, {
    listRef: elementsRef,
    activeIndex,
    onNavigate: setActiveIndex,
    loop: true,
  });
  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions(
    [click, hover, dismiss, role, listNav],
  );

  return {
    open,
    setOpen,
    refs,
    floatingStyles,
    context,
    getReferenceProps,
    getFloatingProps,
    getItemProps,
    activeIndex,
    elementsRef,
    arrow,
    arrowRef,
  };
}

/**
 * Click-triggered menu of actions. Compose `DropdownMenuTrigger` +
 * `DropdownMenuContent` with `DropdownMenuItem`, `DropdownMenuLabel`,
 * `DropdownMenuSeparator`, radio items, and nested submenus.
 *
 * Drop-in for the legacy `@vuer-ai/vuer-uikit` DropdownMenu (Radix).
 * Reimplemented on `@floating-ui/react` (anchored positioning, keyboard list
 * navigation, hover-open submenus).
 */
export function DropdownMenu({
  open,
  defaultOpen = false,
  onOpenChange,
  side = "bottom",
  align = "start",
  sideOffset = 4,
  arrow = true,
  children,
}: DropdownMenuProps) {
  const value = useMenuFloating(
    open,
    defaultOpen,
    onOpenChange,
    side,
    align,
    sideOffset,
    false,
    arrow,
  );
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export interface DropdownMenuTriggerProps extends ComponentProps<"button"> {
  asChild?: boolean;
}
export function DropdownMenuTrigger({
  asChild = false,
  children,
  ...props
}: DropdownMenuTriggerProps) {
  const ctx = useMenuContext("DropdownMenuTrigger");
  const refProps = ctx.getReferenceProps({
    ...props,
    "data-state": ctx.open ? "open" : "closed",
  });
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<Record<string, unknown>>;
    return cloneElement(child, { ref: ctx.refs.setReference, ...refProps });
  }
  return (
    <button ref={ctx.refs.setReference as never} type="button" {...refProps}>
      {children}
    </button>
  );
}

export interface DropdownMenuContentProps
  extends ComponentProps<"div">, LegacyOverlayContentProps {}
export function DropdownMenuContent({
  className,
  children,
  style,
  ...props
}: DropdownMenuContentProps) {
  const ctx = useMenuContext("DropdownMenuContent");
  const hover = useHoverSlider();
  const presence = usePanelPresence(ctx.open);
  const panelRef = useComposedRef<HTMLElement>(
    ctx.refs.setFloating as never,
    presence.ref,
  );
  const activeRow =
    ctx.open && ctx.activeIndex != null
      ? (ctx.elementsRef.current[ctx.activeIndex] ?? null)
      : null;
  // The one travelling hover fill, aimed at floating-ui's active row so the
  // pointer and the arrow keys move the same thing.
  // While the menu folds away the fill stays on the row it was on.
  useLayoutEffect(() => {
    if (ctx.open) hover.track(activeRow);
  }, [activeRow]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!presence.present) return null;
  const rest = stripLegacyOverlayProps(props);
  return (
    <FloatingPortal>
      {/* Disabled the moment it closes: focus returns at the start of the fold. */}
      <FloatingFocusManager
        context={ctx.context}
        modal={false}
        initialFocus={-1}
        disabled={!ctx.open}
      >
        <div
          ref={panelRef}
          style={{ ...ctx.floatingStyles, ...style }}
          className={cn(
            "uikit-panel-in z-[200] min-w-[180px] rounded-[var(--radius)] p-1 font-uikit-ui",
            "bg-uikit-panel text-uikit-ink shadow-uikit-soft outline-none",
            className,
          )}
          data-unfold={unfoldFrom(ctx.context.placement)}
          {...ctx.getFloatingProps(rest)}
          {...presence.closingProps}
        >
          <DropdownMenuArrow />
          <div
            ref={hover.ref}
            data-uikit-hover-host=""
            className="relative isolate flex flex-col"
          >
            {hover.slider}
            <FloatingList elementsRef={ctx.elementsRef}>
              {children}
            </FloatingList>
          </div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}

/** Same seven-pixel wedge as Select, on the edge facing the trigger after flips. */
function DropdownMenuArrow() {
  const ctx = useMenuContext("DropdownMenuArrow");
  if (!ctx.arrow) return null;
  const side = ctx.context.placement.split("-")[0] as Side;
  const edge = {
    top: {
      bottom: -0.5,
      borderBottom: "1px solid var(--faint)",
      borderRight: "1px solid var(--faint)",
      borderBottomRightRadius: 2,
      translate: "0 50%",
    },
    bottom: {
      top: -0.5,
      borderTop: "1px solid var(--faint)",
      borderLeft: "1px solid var(--faint)",
      borderTopLeftRadius: 2,
      translate: "0 -50%",
    },
    left: {
      right: -0.5,
      borderTop: "1px solid var(--faint)",
      borderRight: "1px solid var(--faint)",
      borderTopRightRadius: 2,
      translate: "50% 0",
    },
    right: {
      left: -0.5,
      borderBottom: "1px solid var(--faint)",
      borderLeft: "1px solid var(--faint)",
      borderBottomLeftRadius: 2,
      translate: "-50% 0",
    },
  }[side];
  return (
    <span
      ref={ctx.arrowRef}
      aria-hidden="true"
      data-dropdown-menu-arrow=""
      data-side={side}
      style={{
        position: "absolute",
        width: 7,
        height: 7,
        left: ctx.context.middlewareData.arrow?.x,
        top: ctx.context.middlewareData.arrow?.y,
        ...edge,
        transform: "rotate(45deg)",
        background: "inherit",
        pointerEvents: "none",
      }}
    />
  );
}

// Items are not form controls, so `disabled:` never matches them.
const itemClass =
  "flex w-full items-center gap-2 rounded-uikit-badge px-2 py-1.5 text-uikit-12 leading-uikit-snug cursor-pointer select-none outline-none aria-disabled:opacity-50 aria-disabled:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5";

export interface DropdownMenuItemProps extends Omit<
  ComponentProps<"div">,
  "onSelect"
> {
  /** Fired on activation; the menu closes afterward unless prevented. */
  onSelect?: () => void;
  disabled?: boolean;
  /** Render the single child element instead of a `<div>`. */
  asChild?: boolean;
}
export function DropdownMenuItem({
  className,
  onClick,
  onSelect,
  disabled,
  asChild = false,
  children,
  ...props
}: DropdownMenuItemProps) {
  const ctx = useMenuContext("DropdownMenuItem");
  const { ref, index } = useListItem();
  const active = ctx.activeIndex === index;
  const itemProps = ctx.getItemProps({
    onClick: (e: React.MouseEvent) => {
      onClick?.(e as React.MouseEvent<HTMLDivElement>);
      onSelect?.();
      ctx.setOpen(false);
    },
  });

  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ className?: string }>;
    return cloneElement(child as ReactElement<Record<string, unknown>>, {
      ref,
      role: "menuitem",
      tabIndex: active ? 0 : -1,
      "data-active": active,
      "aria-disabled": disabled,
      className: cn(itemClass, className, child.props.className),
      ...props,
      ...(disabled ? {} : itemProps),
    });
  }

  return (
    <div
      ref={ref as never}
      role="menuitem"
      tabIndex={active ? 0 : -1}
      data-active={active}
      aria-disabled={disabled}
      className={cn(itemClass, className)}
      {...props}
      {...(disabled ? {} : itemProps)}
    >
      {children}
    </div>
  );
}

export function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "px-2 py-1 text-uikit-10 uppercase tracking-uikit-wide text-uikit-muted select-none",
        className,
      )}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      role="separator"
      className={cn("my-1 h-px bg-uikit-faint", className)}
      {...props}
    />
  );
}

/** Portal is folded into Content; passthrough kept for drop-in. */
export function DropdownMenuPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

// --- radio group ---
interface RadioContextValue {
  value?: string;
  onValueChange?: (value: string) => void;
}
const RadioContext = createContext<RadioContextValue>({});

export interface DropdownMenuRadioGroupProps extends ComponentProps<"div"> {
  value?: string;
  onValueChange?: (value: string) => void;
}
export function DropdownMenuRadioGroup({
  value,
  onValueChange,
  children,
  ...props
}: DropdownMenuRadioGroupProps) {
  const ctx = useMemo(() => ({ value, onValueChange }), [value, onValueChange]);
  return (
    <RadioContext.Provider value={ctx}>
      <div role="radiogroup" {...props}>
        {children}
      </div>
    </RadioContext.Provider>
  );
}

export interface DropdownMenuRadioItemProps extends ComponentProps<"div"> {
  value: string;
  disabled?: boolean;
}
export function DropdownMenuRadioItem({
  className,
  value,
  disabled,
  children,
  ...props
}: DropdownMenuRadioItemProps) {
  const menu = useMenuContext("DropdownMenuRadioItem");
  const radio = useContext(RadioContext);
  const { ref, index } = useListItem();
  const active = menu.activeIndex === index;
  const checked = radio.value === value;
  const itemProps = menu.getItemProps({
    onClick: () => {
      radio.onValueChange?.(value);
      menu.setOpen(false);
    },
  });
  return (
    <div
      ref={ref as never}
      role="menuitemradio"
      aria-checked={checked}
      tabIndex={active ? 0 : -1}
      data-active={active}
      className={cn(itemClass, className)}
      {...props}
      {...(disabled ? {} : itemProps)}
    >
      <span className="flex w-3.5 justify-center text-uikit-accent">
        {checked ? "●" : ""}
      </span>
      {children}
    </div>
  );
}

// --- submenu ---
export interface DropdownMenuSubProps {
  defaultOpen?: boolean;
  children: ReactNode;
}
export function DropdownMenuSub({
  defaultOpen = false,
  children,
}: DropdownMenuSubProps) {
  const value = useMenuFloating(
    undefined,
    defaultOpen,
    undefined,
    "right",
    "start",
    0,
    true,
  );
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export interface DropdownMenuSubTriggerProps extends ComponentProps<"div"> {
  disabled?: boolean;
}
export function DropdownMenuSubTrigger({
  className,
  children,
  ...props
}: DropdownMenuSubTriggerProps) {
  const ctx = useMenuContext("DropdownMenuSubTrigger");
  const refProps = ctx.getReferenceProps({
    "data-state": ctx.open ? "open" : "closed",
  });
  return (
    <div
      ref={ctx.refs.setReference as never}
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={ctx.open}
      className={cn(itemClass, "justify-between", className)}
      {...props}
      {...refProps}
    >
      {children}
      <span className="text-uikit-muted">›</span>
    </div>
  );
}

export interface DropdownMenuSubContentProps
  extends ComponentProps<"div">, LegacyOverlayContentProps {}
export function DropdownMenuSubContent({
  className,
  children,
  style,
  ...props
}: DropdownMenuSubContentProps) {
  const ctx = useMenuContext("DropdownMenuSubContent");
  const presence = usePanelPresence(ctx.open);
  const panelRef = useComposedRef<HTMLElement>(
    ctx.refs.setFloating as never,
    presence.ref,
  );
  if (!presence.present) return null;
  const rest = stripLegacyOverlayProps(props);
  return (
    <FloatingPortal>
      <div
        ref={panelRef}
        style={{ ...ctx.floatingStyles, ...style }}
        className={cn(
          "uikit-panel-in z-[201] min-w-[160px] rounded-[var(--radius)] p-1 font-uikit-ui",
          "bg-uikit-panel text-uikit-ink shadow-uikit-soft outline-none",
          className,
        )}
        data-unfold={unfoldFrom(ctx.context.placement)}
        {...ctx.getFloatingProps(rest)}
        {...presence.closingProps}
      >
        <FloatingList elementsRef={ctx.elementsRef}>{children}</FloatingList>
      </div>
    </FloatingPortal>
  );
}

/** Right-aligned keyboard hint (e.g. ⌘C) inside a DropdownMenuItem. */
export function DropdownMenuShortcut({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "ml-auto text-uikit-10 text-uikit-muted tracking-uikit-wide",
        className,
      )}
      {...props}
    />
  );
}
