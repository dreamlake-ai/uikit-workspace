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
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { useOutsideDismiss } from "../../lib/useOutsideDismiss";
import { OverlayArrow } from "../../lib/overlay-arrow";
import { cn } from "../../lib/utils";

/** A portal must inherit the same action boundary as the control that opens it. */
export const ChatControlsEnabled = createContext(true);

interface Props extends ComponentProps<"div"> {
  anchor: RefObject<HTMLElement | null>;
  placement: Placement;
  onDismiss: () => void;
  showArrow?: boolean;
  /** Long choice lists can cross the trigger in a short panel. */
  allowOverlap?: boolean;
  contentClassName?: string;
  onReady?: (surface: HTMLDivElement) => void;
}

function triggerIsInactive(source: HTMLElement | null) {
  return (
    !source ||
    source.matches(":disabled") ||
    !!source.closest("[inert], [hidden]")
  );
}

/** Place a small menu inside its own panel, clear of the transcript and composer scrollers. */
export function ChatAnchoredPopup({
  anchor,
  placement,
  onDismiss,
  onReady,
  showArrow = false,
  allowOverlap = false,
  className,
  contentClassName,
  children,
  ...props
}: Props) {
  const arrowRef = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLDivElement | null>(null);
  const [owner, setOwner] = useState<HTMLElement | null>(null);
  const [blocked, setBlocked] = useState(false);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useLayoutEffect(() => {
    const source = anchor.current;
    if (!source) return;
    // A toolbar can be a stacking context beneath its editor. Paint on their
    // common surface while keeping all fieldset and history restrictions.
    setOwner(
      source.closest<HTMLElement>("[data-chat-panel]") ??
        source.closest<HTMLElement>(
          "[data-chat-composer-root], [data-chat-role]",
        ) ??
        source.closest<HTMLElement>("[data-agent-toolbar]")?.parentElement ??
        source.closest<HTMLElement>("[data-chat-choice], [data-chat-playback]")
          ?.parentElement ??
        source.parentElement,
    );
    const checkBoundary = () => {
      const inactive = triggerIsInactive(source);
      setBlocked(inactive);
      if (inactive) dismiss.current();
    };
    checkBoundary();
    if (typeof MutationObserver === "undefined") return;
    // Only the trigger's ancestors can change its inherited permissions.
    // Never observe transcript contents or message updates.
    const observer = new MutationObserver(checkBoundary);
    for (
      let node: HTMLElement | null = source;
      node;
      node = node.parentElement
    ) {
      observer.observe(node, {
        attributes: true,
        attributeFilter: ["disabled", "hidden", "inert"],
      });
    }
    return () => observer.disconnect();
  }, [anchor]);
  // A display:contents panel still owns permissions and the portal, but has no
  // geometry. Let Floating UI use its real clipping ancestors in that case.
  const boundary =
    owner?.matches("[data-chat-panel]") &&
    owner.ownerDocument.defaultView?.getComputedStyle(owner).display !== "contents"
      ? owner
      : undefined;
  const padding = allowOverlap ? 10 : 4;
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
      flip({ boundary, padding }),
      shift({ boundary, padding, crossAxis: allowOverlap }),
      ...(showArrow ? [arrow({ element: arrowRef, padding: 8 })] : []),
      size({
        boundary,
        padding,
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
  }, [anchor, owner, blocked, setReference, setFloating]);
  useOutsideDismiss(true, [anchor, surface], onDismiss);
  if (!owner || blocked) return null;
  function guardEvent(event: SyntheticEvent) {
    if (!triggerIsInactive(anchor.current)) return false;
    event.preventDefault();
    event.stopPropagation();
    onDismiss();
    return true;
  }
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
      onPointerDownCapture={(event) => {
        if (!guardEvent(event)) props.onPointerDownCapture?.(event);
      }}
      onKeyDownCapture={(event) => {
        if (!guardEvent(event)) props.onKeyDownCapture?.(event);
      }}
      onClickCapture={(event) => {
        if (!guardEvent(event)) props.onClickCapture?.(event);
      }}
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
  return createPortal(content, owner);
}
