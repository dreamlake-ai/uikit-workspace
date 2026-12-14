import {
  arrow,
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useFloating,
  type Placement,
} from "@floating-ui/react";
import {
  createContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { useOutsideDismiss } from "../../lib/useOutsideDismiss";
import { OverlayArrow } from "../../lib/overlay-arrow";
import { cn } from "../../lib/utils";

/** A portal must inherit the same action boundary as the control that opens it. */
export const ChatControlsEnabled = createContext(true);

interface Props extends ComponentProps<"div"> {
  anchor: RefObject<HTMLButtonElement | null>;
  placement: Placement;
  onDismiss: () => void;
  showArrow?: boolean;
  contentClassName?: string;
  onReady?: (surface: HTMLDivElement) => void;
}

/** Place a small menu inside its own panel, clear of the transcript and composer scrollers. */
export function ChatAnchoredPopup({
  anchor,
  placement,
  onDismiss,
  onReady,
  showArrow = false,
  className,
  contentClassName,
  children,
  ...props
}: Props) {
  const arrowRef = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLDivElement | null>(null);
  const [panel, setPanel] = useState<HTMLElement | null | undefined>(undefined);
  useLayoutEffect(() => {
    setPanel(anchor.current?.closest<HTMLElement>("[data-chat-panel]") ?? null);
  }, [anchor]);
  const boundary = panel ?? undefined;
  const {
    refs,
    floatingStyles,
    context,
    placement: resolved,
  } = useFloating({
    placement,
    whileElementsMounted(reference, floating, update) {
      return autoUpdate(reference, floating, update, {
        elementResize: typeof ResizeObserver !== "undefined",
      });
    },
    middleware: [
      offset(showArrow ? 10 : 6),
      flip({ boundary, padding: 4 }),
      shift({ boundary, padding: 4 }),
      ...(showArrow ? [arrow({ element: arrowRef, padding: 8 })] : []),
      size({
        boundary,
        padding: 4,
        apply({ availableHeight, availableWidth, elements }) {
          Object.assign(elements.floating.style, {
            maxHeight: Math.max(0, availableHeight) + "px",
            maxWidth: Math.max(0, availableWidth) + "px",
          });
        },
      }),
    ],
  });
  const ready = useRef(onReady);
  const { setReference, setFloating } = refs;
  useLayoutEffect(() => {
    setReference(anchor.current);
    setFloating(surface.current);
    if (surface.current) ready.current?.(surface.current);
  }, [anchor, panel, setReference, setFloating]);
  useOutsideDismiss(true, [anchor, surface], onDismiss);
  if (panel === undefined) return null;
  const content = (
    <div
      {...props}
      ref={surface}
      data-chat-popup=""
      data-side={resolved.split("-")[0]}
      style={floatingStyles}
      className={cn(
        "uikit-overlay-enter z-[200] min-w-0 rounded-lg bg-uikit-panel text-uikit-ink shadow-uikit-soft",
        className,
      )}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Escape" || event.key === "Tab") {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
          }
          onDismiss();
          // On Tab, continue in the document order of the original control.
          anchor.current?.focus({ preventScroll: true });
        }
      }}
      onBlur={(event) => {
        props.onBlur?.(event);
        const next = event.relatedTarget;
        if (
          next instanceof Node &&
          next !== anchor.current &&
          !surface.current?.contains(next)
        )
          onDismiss();
      }}
    >
      <div
        className={cn(
          "max-h-[inherit] overflow-y-auto overscroll-contain",
          contentClassName,
        )}
      >
        {children}
      </div>
      {showArrow && <OverlayArrow arrowRef={arrowRef} context={context} />}
    </div>
  );
  return panel ? createPortal(content, panel) : content;
}
