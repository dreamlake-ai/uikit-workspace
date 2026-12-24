// Flow-layout virtual list. Same external API as VirtualList, but items
// render in normal document flow instead of absolute + transform.
//
// Layout shape:
//
//   <div class="scroll container, overflow-auto, height=props.height">
//     [stickyHeader]                                ← optional, position:sticky
//     <div style={{paddingTop, paddingBottom}}>     ← flow shell
//       <Item />  ← visible items, in normal flow
//       <Item />
//       ...
//     </div>
//     [loadingMore footer]
//   </div>
//
// `paddingTop` and `paddingBottom` reserve the space the off-screen
// items would occupy. Since items are in normal flow (not absolutely
// positioned), the document's own height = paddings + sum of visible
// item heights, and the scroll container scrolls naturally.
//
// Why this matters vs the absolute+transform sibling VirtualList:
//   - `position: sticky` inside an item works relative to the SCROLL
//     CONTAINER (not the item) — items are no longer containing blocks
//     for sticky descendants
//   - CSS `gap`, `margin`, `padding` on the flow shell work naturally
//   - No transform-induced compositing layer per item
//   - Browser's overflow-anchor keeps scroll position stable when
//     off-screen item heights change (e.g. async measurement)

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import type { VirtualListFlowProps } from "./types";
import { usePullToRefresh } from "./usePullToRefresh";
import { PullRefreshDroplet } from "./PullRefreshDroplet";
import { useLoadAhead } from "./useLoadAhead";
import { useVirtualListFlow } from "./useVirtualListFlow";

interface VirtualListFlowComponentProps<T>
  extends
    Omit<ComponentProps<"div">, "children" | "onScroll">,
    VirtualListFlowProps<T> {
  /** Pull down at the top with touch/trackpad; Alt+R while the list is focused. */
  onRefresh?: () => void;
  refreshing?: boolean;
}

function VirtualListFlowInner<T>(
  {
    items,
    scrollElement,
    itemHeight,
    estimatedItemHeight = 40,
    height = "100%",
    overscan = 3,
    getItemKey,
    children,
    onScroll,
    onRangeChange,
    className,
    style,
    hasMore = false,
    loadingMore = false,
    onLoadMore,
    loadMoreKey = items.length,
    loadMoreThreshold = 80,
    renderLoadingMore,
    stickyHeader,
    stickyHeaderHeight = 0,
    onRefresh,
    refreshing = false,
    ...props
  }: VirtualListFlowComponentProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const external = scrollElement !== undefined;
  const rowsRef = useRef<HTMLDivElement>(null);
  const pullDistance = usePullToRefresh(
    containerRef,
    external ? undefined : onRefresh,
    refreshing,
  );
  const [externalViewport, setExternalViewport] = useState({
    top: 0,
    height: 0,
    distanceToEnd: Infinity,
  });
  const measureExternal = useCallback(() => {
    const rows = rowsRef.current;
    if (!scrollElement || !rows) return;
    const pane = scrollElement.getBoundingClientRect();
    const box = rows.getBoundingClientRect();
    const top = pane.top + scrollElement.clientTop;
    const bottom = top + scrollElement.clientHeight;
    const next = {
      top: Math.max(0, top - box.top),
      height: Math.max(0, bottom - Math.max(top, box.top)),
      distanceToEnd: box.bottom - bottom,
    };
    setExternalViewport((old) =>
      old.top === next.top &&
      old.height === next.height &&
      old.distanceToEnd === next.distanceToEnd
        ? old
        : next,
    );
  }, [scrollElement]);
  useLayoutEffect(() => {
    measureExternal();
  });
  useEffect(() => {
    if (!scrollElement) return;
    const update = () => measureExternal();
    const scroll = () => {
      measureExternal();
      onScroll?.(scrollElement.scrollTop);
    };
    scrollElement.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(scrollElement);
    // Observe the list and preceding layout siblings: expanding metadata above
    // the list changes its offset even when the pane itself does not resize.
    let node: Element | null = containerRef.current;
    while (node && node !== scrollElement) {
      if (node.parentElement)
        for (const sibling of node.parentElement.children)
          observer.observe(sibling);
      node = node.parentElement;
    }
    update();
    return () => {
      observer.disconnect();
      scrollElement.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", update);
    };
  }, [scrollElement, measureExternal, onScroll]);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      (containerRef as React.MutableRefObject<HTMLDivElement | null>).current =
        node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  // Observe scroll container size so visibleRange recalculates when
  // the panel resizes (e.g. parent layout shift).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || external) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });
    ro.observe(container);
    setContainerHeight(container.clientHeight);
    return () => ro.disconnect();
  }, [external]);

  // Measurement bookkeeping. `measurements` is a stable Map (kept in a
  // ref); `measurementVersion` is the signal for re-running the layout
  // useMemo. React 18 auto-batches the multiple bumpVersion calls that
  // happen inside a single ResizeObserver batch into one re-render.
  const measurementsRef = useRef<Map<number, number>>(new Map());
  const [measurementVersion, bumpVersion] = useReducer((n: number) => n + 1, 0);
  const measureItem = useCallback(
    (index: number, height: number, unknownOnly = false) => {
      const current = measurementsRef.current.get(index);
      if (current === height || (unknownOnly && current !== undefined)) return;
      measurementsRef.current.set(index, height);
      bumpVersion();
    },
    [bumpVersion],
  );

  const { visibleRange, spaceAbove, spaceBelow, itemStyle } =
    useVirtualListFlow({
      itemCount: items.length,
      itemHeight,
      estimatedItemHeight,
      containerHeight: external
        ? externalViewport.height
        : Math.max(0, containerHeight - stickyHeaderHeight),
      overscan,
      scrollTop: external ? externalViewport.top : scrollTop,
      measurements: measurementsRef.current,
      measurementVersion,
    });

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop: st } = e.currentTarget;
      setScrollTop(st);
      onScroll?.(st);
    },
    [onScroll],
  );

  useLoadAhead(containerRef, {
    key: loadMoreKey,
    viewport: external
      ? {
          height: externalViewport.height,
          distanceToEnd: externalViewport.distanceToEnd,
        }
      : undefined,
    enabled: hasMore && !refreshing,
    loading: loadingMore,
    threshold: loadMoreThreshold,
    load: onLoadMore,
  });

  const prevRangeRef = useRef({ start: -1, end: -1 });
  useEffect(() => {
    if (
      visibleRange.start !== prevRangeRef.current.start ||
      visibleRange.end !== prevRangeRef.current.end
    ) {
      prevRangeRef.current = visibleRange;
      onRangeChange?.(visibleRange.start, visibleRange.end);
    }
  }, [visibleRange, onRangeChange]);

  const isDynamic = itemHeight === "dynamic";

  const visibleItems: ReactNode[] = [];
  for (
    let i = visibleRange.start;
    i <= visibleRange.end && i < items.length;
    i++
  ) {
    const item = items[i];
    const key = getItemKey ? getItemKey(item, i) : i;
    visibleItems.push(
      <VirtualListFlowItem
        key={key}
        index={i}
        isDynamic={isDynamic}
        measureItem={measureItem}
      >
        {children(item, i, itemStyle)}
      </VirtualListFlowItem>,
    );
  }

  return (
    <div
      ref={setRefs}
      className={cn("relative w-full", !external && "overflow-auto", className)}
      style={{
        height: external ? undefined : height,
        ...(!external && onRefresh
          ? { overscrollBehaviorY: "contain" as const }
          : {}),
        ...style,
      }}
      aria-busy={refreshing || undefined}
      onScroll={external ? undefined : handleScroll}
      {...props}
    >
      {!external && onRefresh && (
        <PullRefreshDroplet distance={pullDistance} refreshing={refreshing} />
      )}
      {stickyHeader && stickyHeaderHeight > 0 && (
        <div className="sticky top-0 z-10">{stickyHeader}</div>
      )}
      <div
        ref={rowsRef}
        data-virtual-flow-rows
        style={{
          paddingTop: spaceAbove,
          paddingBottom: spaceBelow,
        }}
      >
        {visibleItems}
      </div>
      {loadingMore && (
        <div className="py-3 text-center text-xs font-uikit-ui text-uikit-muted opacity-70">
          {renderLoadingMore ?? "Loading more…"}
        </div>
      )}
    </div>
  );
}

// One ResizeObserver per visible item, attached to the wrapper div.
// In dynamic mode the wrapper has no inline height so the browser sizes
// it to content; the observer reports any change back to the parent's
// measurements map. In fixed mode there's no observer — the height
// comes from props directly and we don't wrap children at all.
function VirtualListFlowItem({
  children,
  index,
  isDynamic,
  measureItem,
}: {
  children: ReactNode;
  index: number;
  isDynamic: boolean;
  measureItem: (index: number, height: number, unknownOnly?: boolean) => void;
}) {
  const itemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDynamic || !itemRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // A removed row is reported as 0x0 before the passive cleanup below
        // disconnects. Recording that would collapse its space and move the range.
        if (entry.target.isConnected)
          measureItem(index, entry.contentRect.height);
      }
    });
    ro.observe(itemRef.current);
    // A remounted row keeps its known height: its first commit can be shorter than it settles
    // (a clamp its own layout effect lifts), and the observer reports any real change.
    measureItem(index, itemRef.current.offsetHeight, true);
    return () => ro.disconnect();
  }, [index, isDynamic, measureItem]);

  if (!isDynamic) return <>{children}</>;

  return <div ref={itemRef}>{children}</div>;
}

export const VirtualListFlow = forwardRef(VirtualListFlowInner) as <T>(
  props: VirtualListFlowComponentProps<T> & {
    ref?: React.ForwardedRef<HTMLDivElement>;
  },
) => React.ReactElement;
