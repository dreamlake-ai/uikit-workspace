import {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
} from "react";
import { cn } from "../../lib/utils";

export interface ChatScrollOptions {
  sessionKey?: string;
  followOutput?: boolean;
  bottomThreshold?: number;
}

/** Bind to the element that actually scrolls, including a VirtualListFlow root. */
export function useChatScroll({
  sessionKey,
  followOutput = true,
  bottomThreshold = 48,
}: ChatScrollOptions = {}) {
  const container = useRef<HTMLDivElement>(null);
  const following = useRef(followOutput);
  const position = useRef({ top: 0, extent: 0 });
  const bound = useRef<HTMLDivElement | null>(null);
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const generation = useRef(0);
  const readerMotion = useRef(0);
  const pause = useCallback(() => {
    following.current = false;
    readerMotion.current++;
  }, []);
  const follow = useCallback(() => {
    const node = container.current;
    if (!followOutput || !following.current || !node || node.clientHeight === 0)
      return;
    const extent = Math.max(0, node.scrollHeight - node.clientHeight);
    if (Math.abs(extent - node.scrollTop) < 1) return;
    node.scrollTop = extent;
    position.current = { top: node.scrollTop, extent };
    // Notify virtual lists after React finishes layout. Document capture handlers can render UI.
    const version = generation.current;
    const top = node.scrollTop;
    queueMicrotask(() => {
      if (
        container.current === node &&
        generation.current === version &&
        node.scrollTop === top
      )
        node.dispatchEvent(new Event("scroll"));
    });
  }, [followOutput]);
  const onScroll = useCallback(() => {
    const node = container.current;
    if (!node || node.clientHeight === 0) return;
    const top = node.scrollTop;
    const extent = Math.max(0, node.scrollHeight - node.clientHeight);
    const previous = position.current;
    // The same movement can arrive from the DOM and a virtual-list callback.
    if (top === previous.top && extent === previous.extent) return;
    // A browser clamp and later layout growth can coalesce into one scroll
    // event. Geometry alone cannot distinguish that from scrolling upward.
    // Reader input pauses first; only then does movement update that intent.
    if (!following.current && top < previous.top && extent >= previous.extent)
      pause();
    else if (extent - top <= bottomThreshold) following.current = followOutput;
    else if (
      !following.current &&
      top !== previous.top &&
      extent === previous.extent
    )
      pause();
    position.current = { top, extent };
    if (following.current) follow();
  }, [bottomThreshold, followOutput, follow, pause]);
  const listeners = useRef({ follow, onScroll });
  useLayoutEffect(() => {
    listeners.current = { follow, onScroll };
  }, [follow, onScroll]);
  useLayoutEffect(() => {
    generation.current++;
    following.current = followOutput;
    position.current = { top: 0, extent: 0 };
    follow();
  }, [sessionKey, followOutput, follow]);
  // A plain transcript can become a virtualized or tool-rich transcript during a turn.
  useLayoutEffect(() => {
    const node = container.current;
    if (bound.current === node) return;
    cleanup.current?.();
    cleanup.current = undefined;
    bound.current = node;
    if (!node) return;
    let focused: HTMLElement | null = null;
    let selecting = false;
    const release = () => {
      focused = null;
    };
    const touch = () => {
      release();
      pause();
    };
    const wheel = (event: WheelEvent) => {
      release();
      if (event.deltaY < 0) pause();
      else if (event.deltaY > 0) readerMotion.current++;
    };
    const pointer = (event: PointerEvent) => {
      release();
      selecting = false;
      const interactive =
        event.target instanceof Element &&
        event.target.closest(
          'button, summary, a, input, textarea, [contenteditable="true"], [role="button"], [data-chat-inspect]',
        );
      // Middle-button browser autoscroll is reader intent, except on controls
      // such as links where it opens a new tab instead.
      if (event.button === 1 && !interactive) pause();
      if (event.button !== 0 || interactive) return;
      if (event.target === node) {
        const bounds = node.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        // Native scrollbars occupy space outside the client area (including
        // a left scrollbar in RTL). Blank scrollport clicks keep following.
        if (x < node.clientLeft || x >= node.clientLeft + node.clientWidth)
          pause();
      }
      selecting = true;
    };
    const pointerMove = (event: PointerEvent) => {
      if (selecting && event.buttons === 1) pause();
    };
    const pointerEnd = () => {
      selecting = false;
    };
    const press = (event: Event) => {
      if (
        event.target instanceof Element &&
        event.target.closest("button, summary, a, [data-chat-inspect]")
      )
        pause();
    };
    const focus = (event: FocusEvent) => {
      focused =
        event.target instanceof HTMLElement && event.target !== node
          ? event.target
          : null;
      if (focused) pause();
    };
    const key = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        (event.target instanceof Element &&
          event.target.closest(
            'input, textarea, [contenteditable="true"], [role="textbox"], [role="combobox"], [role="slider"]',
          ))
      )
        return;
      if (
        [
          "PageUp",
          "PageDown",
          "End",
          "Home",
          "ArrowDown",
          "ArrowUp",
          " ",
        ].includes(event.key)
      ) {
        release();
        readerMotion.current++;
        if (
          ["PageUp", "Home", "ArrowUp"].includes(event.key) ||
          (event.key === " " && event.shiftKey)
        )
          pause();
      }
    };
    const measure = () => {
      listeners.current.follow();
      if (
        !focused ||
        document.activeElement !== focused ||
        !node.contains(focused) ||
        !node.clientHeight
      )
        return;
      const item = focused.getBoundingClientRect(),
        bounds = node.getBoundingClientRect();
      if (item.height === 0 || item.height > bounds.height) return;
      if (item.top < bounds.top) node.scrollTop += item.top - bounds.top;
      else if (item.bottom > bounds.bottom)
        node.scrollTop += item.bottom - bounds.bottom;
    };
    const scroll = () => listeners.current.onScroll();
    node.addEventListener("focusin", focus);
    node.addEventListener("pointerdown", pointer);
    node.ownerDocument.addEventListener("pointermove", pointerMove);
    node.ownerDocument.addEventListener("pointerup", pointerEnd);
    node.ownerDocument.addEventListener("pointercancel", pointerEnd);
    node.addEventListener("keydown", key);
    node.addEventListener("wheel", wheel, { passive: true });
    node.addEventListener("touchstart", touch, { passive: true });
    node.addEventListener("click", press, true);
    node.addEventListener("scroll", scroll, { passive: true });
    const resize =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    resize?.observe(node);
    const observeChildren = () => {
      for (const child of node.children) resize?.observe(child);
    };
    observeChildren();
    const mutation =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver((records) => {
            for (const record of records) {
              for (const child of record.removedNodes)
                if (child instanceof Element) resize?.unobserve(child);
              for (const child of record.addedNodes)
                if (child instanceof Element) resize?.observe(child);
            }
            measure();
          })
        : null;
    mutation?.observe(node, { childList: true });
    position.current = {
      top: node.scrollTop,
      extent: Math.max(0, node.scrollHeight - node.clientHeight),
    };
    listeners.current.follow();
    const frame =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame(measure)
        : undefined;
    cleanup.current = () => {
      if (frame !== undefined && typeof cancelAnimationFrame === "function")
        cancelAnimationFrame(frame);
      node.removeEventListener("focusin", focus);
      node.removeEventListener("pointerdown", pointer);
      node.ownerDocument.removeEventListener("pointermove", pointerMove);
      node.ownerDocument.removeEventListener("pointerup", pointerEnd);
      node.ownerDocument.removeEventListener("pointercancel", pointerEnd);
      node.removeEventListener("keydown", key);
      resize?.disconnect();
      mutation?.disconnect();
      node.removeEventListener("wheel", wheel);
      node.removeEventListener("touchstart", touch);
      node.removeEventListener("click", press, true);
      node.removeEventListener("scroll", scroll);
    };
  });
  useLayoutEffect(
    () => () => {
      cleanup.current?.();
      bound.current = null;
      generation.current++;
    },
    [],
  );
  const preserveAnchor = useCallback(
    (row: HTMLElement | null) => {
      const node = container.current;
      if (!row || !node || !node.contains(row)) return () => {};
      pause();
      const version = generation.current;
      const intent = readerMotion.current;
      const key = row.dataset.chatAnchor;
      const offset =
        row.getBoundingClientRect().top - node.getBoundingClientRect().top;
      return () => {
        if (
          version !== generation.current ||
          intent !== readerMotion.current ||
          container.current !== node
        )
          return;
        const current = node.contains(row)
          ? row
          : key === undefined
            ? undefined
            : Array.from(
                node.querySelectorAll<HTMLElement>("[data-chat-anchor]"),
              ).find((item) => item.dataset.chatAnchor === key);
        if (current)
          node.scrollTop +=
            current.getBoundingClientRect().top -
            node.getBoundingClientRect().top -
            offset;
      };
    },
    [pause],
  );
  return { container, follow, onScroll, pause, preserveAnchor };
}

export interface ChatViewportProps
  extends ComponentProps<"div">, ChatScrollOptions {}

/** Use as the single scroll owner between the persistent header and composer. */
export function ChatViewport({
  ref,
  sessionKey,
  followOutput,
  bottomThreshold,
  className,
  children,
  ...props
}: ChatViewportProps) {
  const { container } = useChatScroll({
    sessionKey,
    followOutput,
    bottomThreshold,
  });
  useImperativeHandle(ref, () => container.current!, [container]);
  return (
    <div
      {...props}
      ref={container}
      data-chat-viewport=""
      className={cn(
        "min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain",
        className,
      )}
    >
      {children}
    </div>
  );
}
