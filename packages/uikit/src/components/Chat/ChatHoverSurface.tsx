import {
  cloneElement,
  createContext,
  useContext,
  useRef,
  type HTMLAttributes,
  type ReactElement,
  type Ref,
} from "react";
import { useHoverSlider } from "../../lib/useHoverSlider";
import { useComposedRef } from "../../lib/useModalPresence";
import { cn } from "../../lib/utils";

type SurfaceProps = HTMLAttributes<HTMLElement> & {
  ref?: Ref<HTMLElement>;
  "data-chat-hover-surface"?: string;
};

const InHoverSurface = createContext(false);

/** A single action needs its own surface only when shown on its own. */
export function ChatHoverFallback({
  children,
}: {
  children: ReactElement<SurfaceProps>;
}) {
  return useContext(InHoverSurface) ? (
    children
  ) : (
    <ChatHoverSurface>{children}</ChatHoverSurface>
  );
}

/** Share the kit's single travelling fill between the marked actions on this surface. */
export function ChatHoverSurface({
  children,
  nativeTabs = false,
}: {
  children: ReactElement<SurfaceProps>;
  nativeTabs?: boolean;
}) {
  const hover = useHoverSlider<HTMLElement>();
  const props = children.props;
  const visited = useRef(false);
  const ref = useComposedRef(props.ref, hover.ref);
  function row(target: EventTarget | null) {
    if (!(target instanceof Element)) return null;
    const item = nativeTabs
      ? target.closest<HTMLElement>(
          ".uikit-document-tab-close, .uikit-document-tab-action, .uikit-document-tab",
        )
      : target.closest<HTMLElement>(".uikit-chat-hover-item");
    if (nativeTabs && item?.matches(".uikit-document-tab[data-active]"))
      return null;
    if (
      !item ||
      item.closest("[data-chat-hover-surface]") !== hover.ref.current
    )
      return null;
    visited.current = true;
    return item;
  }
  return cloneElement(
    children,
    {
      ref,
      "data-chat-hover-surface": "",
      className: cn("relative isolate", props.className),
      onPointerMove(event) {
        props.onPointerMove?.(event);
        hover.track(event.pointerType === "touch" ? null : row(event.target));
      },
      onPointerLeave(event) {
        props.onPointerLeave?.(event);
        hover.track(null);
      },
      onFocus(event) {
        props.onFocus?.(event);
        if (event.target.matches(":focus-visible"))
          hover.track(row(event.target));
      },
      onBlur(event) {
        props.onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          hover.track(null);
      },
      onScrollCapture(event) {
        props.onScrollCapture?.(event);
        if (event.target !== event.currentTarget) hover.track(null);
      },
    },
    <InHoverSurface.Provider value={true}>
      {props.children}
    </InHoverSurface.Provider>,
    visited.current && hover.slider,
  );
}
