import {
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  cloneElement,
  isValidElement,
} from "react";
import { cn } from "../../lib/utils";
import { type ToggleShape, roundClass } from "../../lib/toggleShape";

import {
  EDITOR_TOGGLE_INSET,
  EDITOR_TOGGLE_HEIGHT,
  EDITOR_TOGGLE_MS,
  EDITOR_TOGGLE_HOVER,
  editorToggleTrackStyle,
  editorToggleThumbStyle,
  editorToggleFaceStyle,
  editorToggleRadius,
} from "../../lib/editorToggleStyle";

export type ToggleButtonsVariant = "primary" | "secondary" | "ghost" | "panel";
export type ToggleButtonSize = "sm" | "md" | "lg";

const CONTAINER: Record<ToggleButtonsVariant, string> = {
  // Light: the chip tint it always had. Dark: `--uikit-segment-track`, a recess
  // darker than the page, so the page-coloured thumb reads raised (as in light).
  primary: "bg-[var(--uikit-segment-track,var(--chip-bg))]",
  secondary: "bg-[var(--uikit-segment-track,var(--chip-bg))]",
  ghost: "bg-transparent",
  panel: "bg-[var(--chip-bg)]",
};

// The highlight marks *which segment you are on*, not a status, so it reads as
// a raised neutral surface — the segment lifts off the track instead of being
// flooded with accent. Colour stays available for genuine status elsewhere.
//
// `--bg` + a small shadow is not a choice made here; it is the shell all three
// segmented controls already share. Tabs' `segment` pill is `--uikit-segment-thumb` (the page colour, in both themes) with
// the same shadow, and the app's own theme toggle (`.dl-theme-toggle`) says so
// out loud: "Same shell as the kit's segmented controls (ToggleButtons / Tabs
// `segment`): a chip-tinted frame with an elevated thumb riding inside it."
const HIGHLIGHT: Record<ToggleButtonsVariant, string> = {
  primary: "bg-[var(--uikit-segment-thumb,var(--bg))] shadow-uikit-sm",
  secondary: "bg-[var(--uikit-segment-thumb,var(--bg))] shadow-uikit-sm",
  ghost: "bg-uikit-chip shadow-uikit-sm",
  panel: "bg-[var(--uikit-segment-thumb,var(--bg))]",
};

const BTN_VARIANT: Record<ToggleButtonsVariant, string> = {
  panel: "text-uikit-muted data-[selected=true]:text-uikit-ink",
  primary: "text-uikit-ink data-[selected=true]:text-uikit-ink",
  secondary: "text-uikit-ink data-[selected=true]:text-uikit-ink",
  ghost:
    "text-uikit-muted hover:text-uikit-ink data-[selected=true]:text-uikit-ink",
};

// `inset` is the track's own padding (4px normally, 2px when `padding={false}`).
// It is SUBTRACTED from the segment's vertical padding rather than added on top
// of it, so the whole control comes out the height of a Button of the same size
// instead of 8px taller than the button standing next to it. The horizontal
// padding is left alone — a segment needs its width, and the track's 4px at the
// ends is the frame, not part of the label's box.
// Written out as literals, never composed at runtime: Tailwind scans source
// text, so a `py-[${n}px]` built from a variable produces a class name that has
// no rule behind it and the padding silently vanishes.
const SEG_PAD_Y: Record<ToggleButtonSize, Record<number, string>> = {
  sm: { 4: "py-[1px]", 2: "py-[3px]" },
  md: { 4: "py-[3px]", 2: "py-[5px]" },
  lg: { 4: "py-[5px]", 2: "py-[7px]" },
};

function btnSizeClass(size: ToggleButtonSize, icon: boolean, inset = 4) {
  const text = {
    sm: "text-uikit-11 gap-1",
    md: "text-uikit-12 gap-1.5",
    lg: "text-uikit-14 gap-1.5",
  }[size];
  const box = icon
    ? { sm: "size-6 p-1", md: "size-8 p-2", lg: "size-9 p-2.5" }[size]
    : `${{ sm: "px-2.5 leading-[14.5px]", md: "px-3.5 leading-[16.5px]", lg: "px-[18px] leading-[18.5px]" }[size]} ${SEG_PAD_Y[size][inset] ?? SEG_PAD_Y[size][4]}`;
  return `${text} ${box}`;
}

interface Ctx {
  /** Track padding in px — segments subtract it from their own. */
  inset: number;
  value: string;
  onValueChange: (value: string) => void;
  size: ToggleButtonSize;
  variant: ToggleButtonsVariant;
  shape: ToggleShape;
  highlighted: boolean;
  registerItem: (value: string, el: HTMLElement) => void;
  unregisterItem: (value: string) => void;
}
const ToggleButtonsContext = createContext<Ctx | null>(null);

export interface ToggleButtonsProps extends Omit<
  ComponentProps<"div">,
  "onChange"
> {
  value: string;
  onValueChange: (value: string) => void;
  /** Panel controls exactly share the memo Vim toggle: 20px track, 2px inset, 16px thumb. Only groups with at most two options tint the track on hover/focus. */
  variant?: ToggleButtonsVariant;
  size?: ToggleButtonSize;
  padding?: boolean;
  /** Corner shape: `square` (default — 6px segments in a concentric 10px /
   *  8px track) or `round` (stadium track and pill segments). */
  shape?: ToggleShape;
  children: ReactNode;
}

/**
 * Segmented single-select control with a sliding highlight that animates to the
 * active `ToggleButton`. Ported from the legacy `@vuer-ai/vuer-uikit`
 * (measurement-based highlight kept; Radix Slot / CVA dropped). Restyled to
 * DreamLake tokens.
 */
export function ToggleButtons({
  value,
  onValueChange,
  children,
  className,
  size = "md",
  padding = true,
  variant = "primary",
  shape = "square",
  style,
  onPointerOver,
  onPointerLeave,
  onFocusCapture,
  onBlurCapture,
  ...props
}: ToggleButtonsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panel = variant === "panel";
  const inset = panel ? EDITOR_TOGGLE_INSET : padding ? 4 : 2;
  const [hoverColor, setHoverColor] = useState<string | null>(null);
  const [focusColor, setFocusColor] = useState<string | null>(null);
  const itemTone = (target: EventTarget | null) =>
    target instanceof Element
      ? (target.closest<HTMLElement>("[data-toggle-hover-color]:not(:disabled)")
          ?.dataset.toggleHoverColor ?? null)
      : null;

  const [items, setItems] = useState<Map<string, HTMLElement>>(new Map());
  // Count every mounted option, including the selected or disabled one. A
  // multi-choice gutter stays neutral; the thumb alone marks its selection.
  const tone = panel && items.size <= 2 ? (hoverColor ?? focusColor) : null;
  const [highlight, setHighlight] = useState<CSSProperties>({ opacity: 0 });

  const registerItem = useCallback((v: string, el: HTMLElement) => {
    setItems((prev) => (prev.get(v) === el ? prev : new Map(prev).set(v, el)));
  }, []);
  const unregisterItem = useCallback((v: string) => {
    setItems((prev) => {
      if (!prev.has(v)) return prev;
      const next = new Map(prev);
      next.delete(v);
      return next;
    });
  }, []);

  useEffect(() => {
    const el = items.get(value);
    const container = containerRef.current;
    if (el && container) {
      // Centering, a font change or resizing a sibling can move the selected
      // segment even when the value and the selected button's width stay fixed.
      let raf = 0;
      const measure = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const c = container.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          const x = r.left - c.left - container.clientLeft;
          const y = r.top - c.top - container.clientTop;
          setHighlight({
            left: 0,
            top: 0,
            width: r.width,
            height: r.height,
            transform: `translate(${x}px, ${panel ? 0 : y}px)`,
            opacity: 1,
          });
        });
      };
      measure();
      const observer =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver(measure);
      observer?.observe(container);
      for (const item of items.values()) observer?.observe(item);
      return () => {
        cancelAnimationFrame(raf);
        observer?.disconnect();
      };
    }
    setHighlight((p) => ({ ...p, opacity: 0 }));
  }, [value, items, inset, size, variant, panel]);

  // Memoize so the context identity is stable — otherwise every render makes a
  // new object, re-running each ToggleButton's register effect and churning the
  // measurement map, which can leave the sliding highlight stuck at opacity 0.
  const ctx = useMemo(
    () => ({
      inset,
      value,
      onValueChange,
      size,
      variant,
      shape,
      highlighted: !!tone,
      registerItem,
      unregisterItem,
    }),
    [
      inset,
      value,
      onValueChange,
      size,
      variant,
      shape,
      tone,
      registerItem,
      unregisterItem,
    ],
  );

  return (
    <ToggleButtonsContext.Provider value={ctx}>
      <div
        ref={containerRef}
        data-shape={shape}
        data-toggle-variant={variant}
        data-editor-toggle={panel || undefined}
        className={cn(
          "relative inline-flex items-center",
          // Track radius = thumb radius + inset, so the two curves are
          // concentric. 6 + 4 = 10 with `p-1`; 6 + 2 = 8 with `p-0.5`. Giving
          // both the same radius is what makes an inner corner look clipped.
          // `round` swaps both curves for the stadium.
          shape === "round"
            ? "rounded-uikit-round"
            : inset === 4
              ? "rounded-[10px]"
              : "rounded-[8px]",
          roundClass("toggle-buttons", shape),
          CONTAINER[variant],
          // A minimal frame even when padding={false}, so the full-size
          // selection pill has room to sit inside the container instead of
          // bleeding past its tight edge.
          inset === 4 ? "p-1" : "p-0.5",
          className,
        )}
        {...props}
        style={
          {
            ...(panel
              ? {
                  ...editorToggleTrackStyle(shape, tone),
                }
              : {}),
            ...style,
          } as CSSProperties
        }
        onPointerOver={(event) => {
          if (panel) setHoverColor(itemTone(event.target));
          onPointerOver?.(event);
        }}
        onPointerLeave={(event) => {
          setHoverColor(null);
          onPointerLeave?.(event);
        }}
        onFocusCapture={(event) => {
          if (panel)
            setFocusColor(
              event.target.matches(":focus-visible")
                ? itemTone(event.target)
                : null,
            );
          onFocusCapture?.(event);
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setFocusColor(null);
          onBlurCapture?.(event);
        }}
      >
        <div
          className={cn(
            "pointer-events-none absolute",
            HIGHLIGHT[variant],
            shape === "round" ? "rounded-uikit-round" : "rounded-uikit-badge",
          )}
          style={{
            // Same motion as Tabs' segment pill and the app's theme toggle:
            // the thumb springs into place, the box it draws does not. An
            // overshoot on width/height is the pill's far edge lunging past
            // the label it should sit under, so those decelerate instead and
            // land on the same beat.
            //
            // Inline rather than `transition-all`, which also caught the
            // opacity fade that hides the thumb before its first measurement
            // and made it drift in over 200ms.
            transition: [
              "transform var(--uikit-dur-thumb, 420ms) var(--uikit-ease-thumb, cubic-bezier(.34,1.45,.55,1))",
              "width var(--uikit-dur-thumb, 420ms) cubic-bezier(.32,.72,0,1)",
              "height var(--uikit-dur-thumb, 420ms) cubic-bezier(.32,.72,0,1)",
              "opacity 120ms linear",
            ].join(", "),
            ...highlight,
            ...(panel
              ? {
                  ...editorToggleThumbStyle(shape),
                  transition: `transform ${EDITOR_TOGGLE_MS}ms ease, width ${EDITOR_TOGGLE_MS}ms ease, opacity 120ms linear`,
                }
              : {}),
          }}
        />
        {children}
        {panel && (
          <style>{`@media(prefers-reduced-motion:reduce){[data-editor-toggle],[data-editor-toggle]>button,[data-editor-toggle]>div{transition:none !important}}`}</style>
        )}
      </div>
    </ToggleButtonsContext.Provider>
  );
}

export interface ToggleButtonProps extends ComponentProps<"button"> {
  value: string;
  icon?: boolean;
  asChild?: boolean;
  /** With variant="panel", tint the group background on hover/focus only when at most two options are present. Selection remains neutral. */
  hoverColor?: string;
}

export function ToggleButton({
  value,
  children,
  className,
  icon = false,
  asChild = false,
  hoverColor = EDITOR_TOGGLE_HOVER,
  style,
  ref: externalRef,
  ...props
}: ToggleButtonProps) {
  const ctx = useContext(ToggleButtonsContext);
  if (!ctx)
    throw new Error("<ToggleButton> must be used inside <ToggleButtons>");
  const itemRef = useRef<HTMLElement | null>(null);
  const isSelected = ctx.value === value;

  // Merge our measurement ref with any external ref (e.g. a TooltipTrigger
  // asChild passes one in). Without this the external ref would win and our
  // ref would be null, so the button never registers and the highlight breaks.
  const setRef = useCallback(
    (el: HTMLButtonElement | null) => {
      itemRef.current = el;
      if (typeof externalRef === "function") externalRef(el);
      else if (externalRef)
        (externalRef as { current: HTMLButtonElement | null }).current = el;
    },
    [externalRef],
  );

  const { registerItem, unregisterItem } = ctx;
  // Selection, theme and caller callback changes do not change the measured
  // element. Re-registering on every context update feeds state updates back
  // into continuously rendering parents (for example, a canvas zoom control).
  useEffect(() => {
    const el = itemRef.current;
    if (el) {
      registerItem(value, el);
      return () => unregisterItem(value);
    }
  }, [value, registerItem, unregisterItem]);

  const classes = cn(
    "relative z-10 inline-flex items-center justify-center font-normal whitespace-nowrap transition-colors outline-none cursor-pointer",
    // Keyboard focus: inset, so the ring stays inside the segment's track.
    "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-uikit-accent focus-visible:-outline-offset-2",
    "disabled:pointer-events-none disabled:opacity-50",
    ctx.shape === "round" ? "rounded-uikit-round" : "rounded-uikit-badge",
    "[&_svg]:shrink-0 [&_svg]:pointer-events-none",
    BTN_VARIANT[ctx.variant],
    btnSizeClass(ctx.size, icon, ctx.inset),
    className,
  );

  const itemStyle: CSSProperties = {
    ...(ctx.variant === "panel"
      ? {
          height: EDITOR_TOGGLE_HEIGHT - 2 * EDITOR_TOGGLE_INSET,
          minHeight: 0,
          borderRadius: editorToggleRadius(ctx.shape, true),
          paddingBlock: 0,
          ...(icon ? { width: 20, padding: 0 } : {}),
          fontFamily: "var(--f-mono)",
          fontWeight: 600,
          letterSpacing: "0.02em",
          ...editorToggleFaceStyle(isSelected, ctx.highlighted),
          ...(props.disabled ? { opacity: 0.5 } : {}),
          backgroundColor: "transparent",
        }
      : {}),
    ...style,
  };

  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{
      onClick?: (e: unknown) => void;
      className?: string;
    }>;
    return cloneElement(child as ReactElement<Record<string, unknown>>, {
      ref: setRef,
      "data-selected": isSelected,
      "data-toggle-hover-color": hoverColor,
      "aria-pressed": isSelected,
      style: {
        ...itemStyle,
        ...(child.props as { style?: CSSProperties }).style,
      },
      className: cn(classes, child.props.className),
      onClick: (e: unknown) => {
        child.props.onClick?.(e);
        ctx.onValueChange(value);
      },
    });
  }

  return (
    <button
      ref={setRef}
      type="button"
      data-selected={isSelected}
      data-toggle-hover-color={hoverColor}
      aria-pressed={isSelected}
      style={itemStyle}
      className={classes}
      onClick={() => ctx.onValueChange(value)}
      {...props}
    >
      {children}
    </button>
  );
}

/** `ToggleButtons` with `shape="round"` — stadium track and pill segments. */
export function ToggleButtonsRound(props: Omit<ToggleButtonsProps, "shape">) {
  return <ToggleButtons {...props} shape="round" />;
}
