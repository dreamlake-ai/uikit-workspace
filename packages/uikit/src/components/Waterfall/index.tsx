import {
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
  useRef,
  useId,
  useMemo,
} from "react";

import { TimelineMarkers, eventIndex } from "../MediaTransport/MediaScrubber";
import { ResizeDivider } from "../ResizableLayout/ResizeDivider";
import { cn } from "../../lib/utils";
import { TooltipProvider } from "../Tooltip";
import { CursorOverlay } from "./CursorOverlay";
import { useViewport } from "./hooks/useViewport";
import { NavigationControls } from "./NavigationControls";
import { Tick } from "./Tick";
import { layoutRuler } from "./rulerLayout";
import { TimelineEvent } from "./TimelineEvent";
import { TimelineProcessBar } from "./TimelineProcessBar";
import { TimeRuleEventDot } from "./TimeRuleEventDot";
import { type LogItemType, type LogItemWithMeta } from "./types";
import { formatDuration, leftWedgeClasses, rightWedgeClasses } from "./utils";
import { LeftWedge, RightWedge } from "./Wedges";
import { WheelZoomContext } from "./WheelZoomContext";
import {
  SyncDragY,
  SyncScroll,
  SyncScrollProvider,
  SyncScrollSlave,
} from "../SyncScroll";
import { TreeSearchBar, TreeView } from "../TreeView";
import { useSameRows } from "../TreeView/rows";
import { useWaterfallTree } from "./hooks/useWaterfallTree";

import { WaterfallPlayer, type WaterfallPlayerProps } from "./WaterfallPlayer";
export * from "./WaterfallPlayer";
export * from "./types";
export * from "./utils";

export interface WaterfallRowContext {
  /** Time under the pointer (including snap), or the supplied playhead when idle. */
  time: number | null;
  panelWidth: number;
  prefix: string;
}

/** Keyboard navigation uses the full stream, including samples that share
 * a diamond. Duplicate timestamps count as one stop. */
function seekEvent(
  event: React.KeyboardEvent,
  times: readonly number[],
  start: number,
  end: number,
  cursor: number,
  seek: (time: number) => void,
) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey)
    return;
  const key = event.key;
  let i: number;
  if (key === "Home") i = eventIndex(times, start);
  else if (key === "End") i = eventIndex(times, end, true) - 1;
  else if (key === "ArrowRight" || key === "ArrowUp")
    i = eventIndex(times, cursor, true);
  else if (key === "ArrowLeft" || key === "ArrowDown")
    i = eventIndex(times, cursor) - 1;
  else return;
  event.preventDefault();
  event.stopPropagation();
  if (times[i] >= start && times[i] <= end) seek(times[i]);
}

/** Use complete path components only. Searching or collapsing a row must
 * never change which part of the label the header represents. */
function sharedPrefix(items: LogItemType[], requested?: string): string {
  if (!requested || !items.length) return "";
  if (requested !== "auto") {
    return items.every(
      ({ label }) =>
        label.startsWith(requested) && label.length > requested.length,
    )
      ? requested
      : "";
  }
  if (items.length < 2) return "";
  const first = items[0].label;
  let end = first.length;
  for (let i = 1; i < items.length; i++) {
    const next = items[i].label;
    end = Math.min(end, next.length);
    let j = 0;
    while (j < end && first[j] === next[j]) j++;
    end = j;
    if (end <= 1) return "";
  }
  const slash = first.lastIndexOf("/", end - 1);
  return slash > 0 && items.every(({ label }) => label.length > slash + 1)
    ? first.slice(0, slash + 1)
    : "";
}

export interface WaterfallProps {
  logData: LogItemType[];
  temporalCursor?: number;
  /** Label the current playhead on the ruler and use the same clock on hover. */
  formatPlayhead?: (seconds: number) => string;
  /** Hide the floating pan and zoom controls in a compact host. */
  showNavigation?: boolean;
  /** Reserve plot space when the list is wide. Capped at half the available width. */
  minPlotWidth?: number;
  /** Show a shared slash path once, or provide an exact, shared prefix. */
  labelPrefix?: string;
  /** Shorten the text after the prefix. Search always uses the full original label. */
  formatRowLabel?: (label: string, context: WaterfallRowContext) => string;
  /** Header for the left pane. Include context.prefix when using labelPrefix. */
  renderRowHeader?: (context: WaterfallRowContext) => ReactNode;
  /** Add a reading or other compact content after the row's existing actions. */
  renderRowInsert?: (
    item: LogItemWithMeta,
    context: WaterfallRowContext,
  ) => ReactNode;
  /** Draw inside a duration bar. Return null to keep the standard bar and duration. */
  renderRowTrack?: (item: LogItemWithMeta) => ReactNode;
  /** Initial list width in pixels; changing this prop resets the requested width. */
  panelWidth?: number;
  /** Enable the draggable/keyboard list divider (default: true). */
  resizable?: boolean;
  /** Preferred minimum list width in pixels (default: 160; relaxed on narrow containers). */
  minPanelWidth?: number;
  /** Maximum list width in pixels (default: Infinity; timeline space is always reserved). */
  maxPanelWidth?: number;
  /** Called with the new pixel width after a user resize. */
  onPanelWidthChange?: (width: number) => void;
  onTemporalCursorChange?: (time: number) => void;
  getIcon: (item: LogItemType) => ReactNode;
  /** External hover state (optional - will use internal state if not provided) */
  hoveredId?: string | null;
  /** External hover setter (optional - will use internal state if not provided) */
  onItemHover?: (id: string | null) => void;
  /** Minimum zoom viewWindow duration in seconds (default: 0.01) */
  minWindow?: number;
  /** Maximum zoom viewWindow duration in seconds (default: Infinity; no zoom-out limit) */
  maxWindow?: number;
  /** Zoom factor for mouse wheel zoom (default: 1.1) */
  zoomFactor?: number;
  /** Enable wheel handling for pan and zoom (default: true) */
  enabled?: boolean;
  /** Children elements to render within the timeline */
  children?: ReactNode;
  /** Additional CSS classes for the wrapper */
  className?: string;
}

/**
 * Timeline waterfall — a list/tree of events on the left, a zoomable, pannable
 * time axis on the right. Manages its own viewport, search, and expansion state.
 *
 * Ported from the legacy `@vuer-ai/vuer-uikit` Waterfall; restyled to DreamLake
 * panel/tone tokens.
 */
export const Waterfall = memo(function Waterfall(
  props: WaterfallProps | WaterfallPlayerProps,
) {
  return "playback" in props ? (
    <WaterfallPlayer {...props} />
  ) : (
    <EventWaterfall {...props} />
  );
});

/** A function that never changes and calls the newest one it was given. */
function useLatest<A extends unknown[]>(fn: (...args: A) => void) {
  const latest = useRef(fn);
  latest.current = fn;
  return useCallback((...args: A) => latest.current(...args), []);
}

/** Give the row callbacks a context that says if they read the time. If they do not, a move of
 *  the cursor asks them nothing. */
function useRowContext(
  panelWidth: number,
  prefix: string,
  time: number | null,
) {
  const reads = useRef(false);
  const newest = useRef(time);
  newest.current = time;
  const now = reads.current ? time : null;
  return useMemo<WaterfallRowContext>(
    () => ({
      panelWidth,
      prefix,
      get time() {
        reads.current = true;
        return newest.current;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [panelWidth, prefix, now],
  );
}

function EventWaterfall({
  logData,
  labelPrefix,
  formatRowLabel,
  renderRowHeader,
  renderRowInsert,
  renderRowTrack,
  temporalCursor,
  formatPlayhead,
  showNavigation = true,
  minPlotWidth = 120,
  onTemporalCursorChange,
  getIcon,
  panelWidth = 300,
  resizable = true,
  minPanelWidth = 160,
  maxPanelWidth = Infinity,
  onPanelWidthChange,
  className,
  hoveredId: externalHoveredId,
  onItemHover: externalOnItemHover,
  minWindow = 0.01,
  maxWindow = Infinity,
  zoomFactor = 1.1,
  enabled = true,
  children,
}: WaterfallProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const [requestedWidth, setRequestedWidth] = useState(panelWidth);
  useEffect(() => setRequestedWidth(panelWidth), [panelWidth]);
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    setContainerWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // Reserve room for the timeline without squeezing the tree off a phone.
  const available =
    containerWidth === null
      ? Infinity
      : Math.max(
          0,
          containerWidth -
            Math.min(Math.max(0, minPlotWidth), containerWidth / 2),
        );
  const maximum = Math.max(0, Math.min(maxPanelWidth, available));
  const minimum = Math.max(0, Math.min(minPanelWidth, maximum));
  const effectiveWidth = Math.max(minimum, Math.min(maximum, requestedWidth));
  const liveWidthRef = useRef(effectiveWidth);
  liveWidthRef.current = effectiveWidth;
  const resizePanel = (width: number) => {
    const next = Math.max(minimum, Math.min(maximum, width));
    const previous = liveWidthRef.current;
    liveWidthRef.current = next;
    setRequestedWidth(next);
    if (next !== previous) onPanelWidthChange?.(next);
  };
  const [temporalMarkers, setTemporalMarkers] = useState<number[]>([]);

  const [hover, setHover] = useState<string | null>(null);
  const hoveredId = externalHoveredId === undefined ? hover : externalHoveredId;
  const setHoveredId = useLatest(externalOnItemHover ?? setHover);

  const {
    visibleData,
    expandedItems,
    toggleItem: toggle,
    hasDescendants,
    renderLabel,
    hasActiveSearch,
    searchProps,
  } = useWaterfallTree({ data: logData });
  const visibleLogData = useSameRows(visibleData);
  const toggleItem = useLatest(toggle);
  const { isRegexValid, searchResultsCount } = searchProps;
  const prefix = useMemo(
    () => sharedPrefix(logData, labelPrefix),
    [logData, labelPrefix],
  );

  const plotWidth =
    containerWidth === null ? Infinity : containerWidth - effectiveWidth;
  const {
    viewStart,
    viewDuration,
    timelineContainerRef,
    timeToPercent,
    ticks,
    eventDots,
    streams,
    handlePan,
    handleZoomDragStart,
    setViewStart,
    setViewDuration,
    cursorVisible,
    cursorTime,
    activeTemporalCursor,
    handleTimelineClick,
    cursorPosition,
    cursorLabel,
    showMagnet,
  } = useViewport({
    initialLogData: logData,
    plotWidth,
    visibleLogData,
    minWindow,
    maxWindow,
    onTemporalCursorChange,
    temporalCursor,
  });

  const panelRef = useRef<HTMLDivElement>(null);
  const dragOrigin = useRef<{ x: number; y: number } | null>(null);
  const [gutter, setGutter] = useState(0);
  const showHeader = !!(prefix || renderRowHeader);
  // A classic scrollbar consumes layout space. ResizeObserver also catches
  // the gutter appearing when a search clears or a group expands.
  useEffect(() => {
    const list = panelRef.current?.querySelector<HTMLElement>(
      "[data-waterfall-list]",
    );
    if (!showHeader || !list) return;
    const sync = () =>
      setGutter(Math.max(0, list.offsetWidth - list.clientWidth));
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    return () => observer.disconnect();
  }, [showHeader]);

  const playhead = Number.isFinite(activeTemporalCursor)
    ? activeTemporalCursor
    : null;
  const context: WaterfallRowContext = {
    panelWidth: effectiveWidth,
    prefix,
    time: cursorVisible ? cursorTime : playhead,
  };
  // Only draw labels that fit. Outside ticks used to crowd the first and last labels.
  const inView =
    playhead != null &&
    playhead >= viewStart &&
    playhead <= viewStart + viewDuration;
  const readoutTime = cursorVisible ? cursorTime : inView ? playhead : null;
  const readout =
    readoutTime != null ? formatPlayhead?.(readoutTime) : undefined;
  const label = readout ?? (cursorVisible ? cursorLabel : undefined);
  const { ticks: rulerTicks, badgeWidth: tagWidth } = layoutRuler(
    ticks,
    plotWidth,
    timeToPercent,
    label && readoutTime != null
      ? { time: readoutTime, label, magnet: cursorVisible && showMagnet }
      : undefined,
  );
  const showCount = hasActiveSearch && isRegexValid;
  const insertContext = useRowContext(effectiveWidth, prefix, context.time);
  // An unchanged row keeps its entry, so that the list can skip it.
  const made = useMemo(
    () => new WeakMap<LogItemWithMeta, (typeof visibleLogData)[number]>(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [renderRowInsert, insertContext],
  );
  const entries = useMemo(
    () =>
      renderRowInsert
        ? visibleLogData.map((item) => {
            const known = made.get(item);
            if (known) return known;
            const insert = renderRowInsert(item, insertContext);
            const entry =
              insert == null || insert === false
                ? item
                : {
                    ...item,
                    actions: (
                      <>
                        {item.actions}
                        <span
                          data-waterfall-insert=""
                          className="inline-flex shrink-0 items-center"
                        >
                          {insert}
                        </span>
                      </>
                    ),
                  };
            made.set(item, entry);
            return entry;
          })
        : visibleLogData,
    [visibleLogData, renderRowInsert, insertContext, made],
  );
  // The words of all labels in one key: a host may pass a new `formatRowLabel` each time.
  const words = visibleLogData.map(({ label }) => {
    const name = label.slice(prefix.length);
    return [label, formatRowLabel?.(name, context) ?? name];
  });
  const wordsKey = JSON.stringify(words);
  // Its identity changes with the data. Without a search it does nothing, so it does not count.
  const highlight = hasActiveSearch ? renderLabel : undefined;
  const rowLabel = useMemo(() => {
    const texts = new Map(JSON.parse(wordsKey) as [string, string][]);
    return (label: string, id: string) => {
      const text = texts.get(label) ?? label.slice(prefix.length);
      return (
        <span title={label} data-waterfall-label={label}>
          {text !== label && <span className="sr-only">{label}</span>}
          <span aria-hidden={text !== label || undefined}>
            {highlight ? highlight(text, id) : text}
          </span>
        </span>
      );
    };
  }, [wordsKey, prefix, highlight]);
  const cursorInView = Math.max(
    viewStart,
    Math.min(viewStart + viewDuration, playhead ?? viewStart),
  );
  const countInBar = !showHeader && showCount;
  const searchBar = useMemo(
    () => (
      <TreeSearchBar
        className="p-1"
        showResultCount={countInBar}
        {...searchProps}
      />
    ),
    // Its setters only set state, so an old one does the same as a new one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      countInBar,
      searchProps.searchQuery,
      searchProps.isCaseSensitive,
      searchProps.isRegex,
      isRegexValid,
      searchResultsCount,
    ],
  );
  const mark = useLatest((time: number) => {
    if (onTemporalCursorChange) onTemporalCursorChange(time);
    else setTemporalMarkers((prev) => [...prev, time]);
  });

  return (
    <TooltipProvider>
      <SyncScrollProvider>
        <div
          data-waterfall=""
          ref={containerRef}
          className={cn(
            "bg-uikit-panel text-uikit-ink rounded-[var(--radius)] mx-auto flex h-full min-h-0 w-full flex-col overflow-hidden font-uikit-ui shadow-uikit-soft",
            className,
          )}
        >
          {showHeader && (
            <div
              data-waterfall-header=""
              className="text-uikit-muted border-uikit-faint/50 flex h-7 shrink-0 items-stretch border-b text-xs"
            >
              <div
                className="border-uikit-faint/50 grid shrink-0 items-center overflow-hidden border-r"
                style={{
                  width: effectiveWidth,
                  container: "waterfall-panel / inline-size",
                }}
                title={prefix || undefined}
              >
                <div
                  className="grid min-w-0 px-2"
                  style={{ marginInlineEnd: gutter }}
                >
                  {renderRowHeader ? (
                    renderRowHeader(context)
                  ) : (
                    <span className="truncate font-uikit-mono">{prefix}</span>
                  )}
                </div>
              </div>
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2 px-2">
                <span className="truncate">
                  {showCount
                    ? searchResultsCount +
                      (searchResultsCount === 1 ? " result" : " results")
                    : null}
                </span>
                <span
                  data-waterfall-time=""
                  className="shrink-0 font-uikit-mono tabular-nums"
                >
                  {context.time == null ? "" : formatDuration(context.time)}
                </span>
              </div>
            </div>
          )}
          {/* Header Section with Search and Timeline Ruler */}
          <div className="relative flex h-full min-h-0 flex-row items-stretch">
            {/* Search Bar and Tree View */}
            <div
              data-waterfall-entries=""
              ref={panelRef}
              id={panelId}
              className="border-uikit-faint/50 relative flex h-full min-w-0 flex-none flex-col overflow-hidden border-r"
              style={{
                width: effectiveWidth,
                container: "waterfall-panel / inline-size",
              }}
            >
              {searchBar}
              <SyncScroll
                data-waterfall-list=""
                className="flex-1 overflow-y-auto"
              >
                <TreeView
                  chevronPosition="trailing"
                  className="[&_[data-tree-row]]:rounded-l-md [&_[data-tree-row]]:rounded-r-none"
                  data={entries}
                  getIcon={getIcon}
                  expandedItems={expandedItems}
                  onToggleItem={toggleItem}
                  onItemHover={setHoveredId}
                  hoveredId={hoveredId}
                  hasDescendants={hasDescendants}
                  renderLabel={
                    prefix || formatRowLabel
                      ? rowLabel
                      : hasActiveSearch
                        ? renderLabel
                        : undefined
                  }
                />
              </SyncScroll>
            </div>
            {resizable && (
              <div
                role="separator"
                tabIndex={0}
                aria-label="Resize entry pane"
                aria-orientation="vertical"
                aria-controls={panelId}
                aria-valuemin={minimum}
                aria-valuemax={Number.isFinite(maximum) ? maximum : undefined}
                aria-valuenow={effectiveWidth}
                className="absolute inset-y-0 z-30 w-3 cursor-col-resize focus-visible:outline-2 focus-visible:outline-uikit-ink"
                style={{ left: effectiveWidth - 6 }}
                onKeyDown={(event) => {
                  if (
                    event.defaultPrevented ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.altKey
                  )
                    return;
                  const step = event.shiftKey ? 50 : 10;
                  let next: number;
                  if (event.key === "ArrowLeft") next = effectiveWidth - step;
                  else if (event.key === "ArrowRight")
                    next = effectiveWidth + step;
                  else if (event.key === "Home") next = minimum;
                  else if (event.key === "End" && Number.isFinite(maximum))
                    next = maximum;
                  else return;
                  event.preventDefault();
                  resizePanel(next);
                }}
              >
                <ResizeDivider
                  axis="x"
                  size={12}
                  onResize={(delta) =>
                    resizePanel(liveWidthRef.current + delta)
                  }
                />
              </div>
            )}
            <div
              data-waterfall-axis=""
              onPointerDownCapture={(e) => {
                dragOrigin.current = { x: e.clientX, y: e.clientY };
              }}
              onClickCapture={(e) => {
                const start = dragOrigin.current;
                dragOrigin.current = null;
                // Releasing a scroll drag over the same trace is also a DOM click.
                if (
                  start &&
                  e.detail > 0 &&
                  Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4
                ) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              ref={timelineContainerRef}
              className="overflow-y-none scrollbar-hide relative flex h-full min-w-0 flex-1 cursor-crosshair flex-col overflow-x-hidden pl-px active:cursor-grabbing"
            >
              {/* Timeline Ruler */}
              <div
                className="sticky top-0 focus-visible:outline-2 focus-visible:outline-uikit-ink focus-visible:-outline-offset-2"
                {...(onTemporalCursorChange && {
                  role: "slider",
                  tabIndex: 0,
                  "aria-label": "Time in view",
                  "aria-valuemin": viewStart,
                  "aria-valuemax": viewStart + viewDuration,
                  "aria-valuenow": cursorInView,
                  "aria-valuetext": (formatPlayhead ?? formatDuration)(
                    cursorInView,
                  ),
                  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
                    if (
                      event.defaultPrevented ||
                      event.ctrlKey ||
                      event.metaKey ||
                      event.altKey
                    )
                      return;
                    const step =
                      10 ** (Math.floor(Math.log10(viewDuration)) - 2);
                    const direction =
                      event.key === "ArrowRight" || event.key === "ArrowUp"
                        ? 1
                        : event.key === "ArrowLeft" || event.key === "ArrowDown"
                          ? -1
                          : 0;
                    let next = cursorInView;
                    if (direction)
                      next += direction * step * (event.shiftKey ? 10 : 1);
                    else if (event.key === "Home") next = viewStart;
                    else if (event.key === "End")
                      next = viewStart + viewDuration;
                    else return;
                    event.preventDefault();
                    event.stopPropagation();
                    onTemporalCursorChange(
                      Math.max(
                        viewStart,
                        Math.min(viewStart + viewDuration, next),
                      ),
                    );
                  },
                })}
                onClick={
                  onTemporalCursorChange ? handleTimelineClick : undefined
                }
              >
                <div className="border-uikit-faint/50 relative h-8 border-b">
                  {/* Timeline markers */}
                  {rulerTicks.map((marker, ind) => (
                    <Tick
                      key={marker.time}
                      time={marker.time}
                      label={marker.label}
                      timeToPercent={timeToPercent}
                      zIndex={ind < rulerTicks.length - 1 ? 10 : 0}
                    />
                  ))}
                  {/* Key event dots */}
                  {eventDots.map(({ time }, tickIndex) => (
                    <TimeRuleEventDot
                      key={`snap-${time}-${tickIndex}`}
                      percent={timeToPercent(time)}
                    />
                  ))}
                </div>
                {!showHeader && showCount && (
                  <div
                    aria-hidden="true"
                    className="text-uikit-10 invisible pb-1"
                  >
                    0 results
                  </div>
                )}
              </div>
              {/* Timeline Content */}
              <WheelZoomContext
                className="scrollbar-hide relative h-full max-h-full overflow-auto"
                viewStart={viewStart}
                viewDuration={viewDuration}
                onViewStartChange={setViewStart}
                onWindowChange={setViewDuration}
                minWindow={minWindow}
                maxWindow={maxWindow}
                zoomFactor={zoomFactor}
                enabled={enabled}
              >
                {/* Timeline Events */}
                <SyncDragY className="scrollbar-hide hide-scrollbar relative h-full w-full">
                  {visibleLogData.map((item, index) => {
                    // Hover mirrors the tree: hovering a row highlights that row
                    // and its whole subtree, as one block with rounded outer
                    // corners (same warm-amber token as the left panel).
                    const inHover = (it: LogItemWithMeta) =>
                      hoveredId != null &&
                      (hoveredId === it.id ||
                        (it.ancestors ?? []).some((a) => a.id === hoveredId));
                    const hov = inHover(item);
                    const prevHov =
                      index > 0 && inHover(visibleLogData[index - 1]);
                    const nextHov =
                      index < visibleLogData.length - 1 &&
                      inHover(visibleLogData[index + 1]);
                    const hoverRadiusClass = !hov
                      ? ""
                      : prevHov && nextHov
                        ? ""
                        : prevHov
                          ? "rounded-br-[var(--radius)]"
                          : nextHov
                            ? "rounded-tr-[var(--radius)]"
                            : "rounded-r-[var(--radius)]";
                    const times = streams.get(item.id);
                    if (times) {
                      const end = viewStart + viewDuration;
                      return (
                        <div
                          key={item.id}
                          data-slot="waterfall-events"
                          data-waterfall-events={item.id}
                          className={cn(
                            "relative h-[32px] w-full focus-visible:outline-2 focus-visible:outline-uikit-ink focus-visible:-outline-offset-2",
                            hov && "bg-uikit-tree-hover",
                            hoverRadiusClass,
                          )}
                          onMouseEnter={() => setHoveredId(item.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onClick={(event) => handleTimelineClick(event, mark)}
                          {...(onTemporalCursorChange &&
                            times.length > 0 && {
                              role: "slider",
                              tabIndex: 0,
                              "aria-label": item.label + " event time",
                              "aria-valuemin": viewStart,
                              "aria-valuemax": end,
                              "aria-valuenow": cursorInView,
                              "aria-valuetext": (
                                formatPlayhead ?? formatDuration
                              )(cursorInView),
                              onKeyDown: (event: React.KeyboardEvent) =>
                                seekEvent(
                                  event,
                                  times,
                                  viewStart,
                                  end,
                                  cursorInView,
                                  onTemporalCursorChange,
                                ),
                            })}
                        >
                          <TimelineMarkers
                            times={times}
                            start={viewStart}
                            end={end}
                          />
                        </div>
                      );
                    }
                    return item.time === undefined ? (
                      // Render TimelineProcessBar for duration events
                      <TimelineProcessBar
                        track={renderRowTrack?.(item)}
                        key={item.id}
                        item={item}
                        isHovered={hov}
                        hoverRadiusClass={hoverRadiusClass}
                        onHover={setHoveredId}
                        onClick={mark}
                        viewStart={viewStart}
                        viewWindow={viewDuration}
                        timeToPercent={timeToPercent}
                      />
                    ) : (
                      // Render TimelineEvent for instant events (with time property)
                      <TimelineEvent
                        key={item.id}
                        item={item}
                        isHovered={hov}
                        hoverRadiusClass={hoverRadiusClass}
                        onHover={setHoveredId}
                        onClick={mark}
                        timeToPercent={timeToPercent}
                      />
                    );
                  })}
                </SyncDragY>

                {/* Out of range wedges (left) */}
                <SyncScrollSlave className="scrollbar-hide pointer-events-none absolute top-0 left-0 z-10 h-full w-2">
                  {visibleLogData.map((item, index) => (
                    <LeftWedge
                      key={`left-wedge-${item.id}`}
                      item={item}
                      classes={rightWedgeClasses}
                      viewStart={viewStart}
                      index={index}
                    />
                  ))}
                </SyncScrollSlave>

                {/* Out of range wedges (right) */}
                <SyncScrollSlave className="scrollbar-hide pointer-events-none absolute top-0 right-0 z-10 h-full w-2">
                  {visibleLogData.map((item, index) => (
                    <RightWedge
                      key={`right-wedge-${item.id}`}
                      item={item}
                      classes={leftWedgeClasses}
                      viewEnd={viewStart + viewDuration}
                      index={index}
                    />
                  ))}
                </SyncScrollSlave>

                {/* Custom children content */}
                {children}
                {showNavigation && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 justify-center pb-4">
                    <NavigationControls
                      viewDuration={viewDuration}
                      handlePan={handlePan}
                      handleZoomDragStart={handleZoomDragStart}
                    />
                  </div>
                )}
              </WheelZoomContext>

              {temporalMarkers.map((time, index) => (
                <div
                  key={`marker-${time}-${index}`}
                  className="pointer-events-none absolute top-0 h-8 w-20 cursor-pointer"
                  style={{
                    zIndex: 110,
                    left: `calc(${timeToPercent(time)}% - 2.5rem)`,
                  }}
                  onClick={() => {
                    setTemporalMarkers((prev) =>
                      prev.filter((_, i) => i !== index),
                    );
                  }}
                  title="Click to remove marker"
                >
                  <div className="pointer-events-auto relative h-full w-full" />
                  <CursorOverlay
                    left={50}
                    label={`T${index + 1}`}
                    color="var(--tone-blue)"
                    showReadout={true}
                    variant="static"
                    zIndex={110}
                  />
                </div>
              ))}

              {inView && (
                <CursorOverlay
                  data-slot="waterfall-playhead"
                  aria-hidden="true"
                  style={{
                    marginLeft: playhead === viewStart + viewDuration ? -1 : 0,
                  }}
                  left={timeToPercent(playhead)}
                  color="var(--waterfall-playhead, var(--uikit-accent))"
                  label={readout}
                  showReadout={!!readout && !cursorVisible}
                  readoutWidth={tagWidth}
                />
              )}
              {/*Interactive cursor with readout */}
              {cursorVisible && (
                <CursorOverlay
                  left={cursorPosition}
                  label={label}
                  readoutWidth={tagWidth}
                  color="var(--tone-red)"
                  showReadout
                  showMagnet={showMagnet}
                  className="transition-opacity duration-150"
                  zIndex={100}
                />
              )}
            </div>
          </div>
        </div>
      </SyncScrollProvider>
    </TooltipProvider>
  );
}

export * from "./CameraTile";
