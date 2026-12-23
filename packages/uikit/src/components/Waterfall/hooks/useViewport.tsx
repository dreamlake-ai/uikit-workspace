import { useState, useMemo, useRef, useCallback, useEffect } from "react";

import {
  eventIndex,
  orderedEventTimes,
} from "../../MediaTransport/MediaScrubber";
import { type LogItemType, type LogItemWithMeta } from "../types";
import { formatDuration, TOTAL_DURATION } from "../utils";

interface UseViewportProps {
  visibleLogData: LogItemWithMeta[];
  initialLogData?: LogItemType[];
  onTemporalCursorChange?: (time: number) => void;
  temporalCursor?: number;
  plotWidth?: number;
  minWindow?: number;
  maxWindow?: number;
}

export function useViewport({
  visibleLogData,
  initialLogData = [],
  plotWidth = Infinity,
  minWindow = 0.01,
  maxWindow = Infinity,
  onTemporalCursorChange,
  temporalCursor,
}: UseViewportProps) {
  // A live log can mount with just its first message. Follow the full input
  // until the reader picks a range. Filtering never changes the fitted data.
  type Window = { start: number; duration: number };
  const [manual, setManual] = useState<Window | null>(null);
  const fitted = useMemo(() => {
    if (manual) return manual;
    let first = Infinity;
    let last = -Infinity;
    const include = (value: number | undefined) => {
      if (value !== undefined && Number.isFinite(value)) {
        first = Math.min(first, value);
        last = Math.max(last, value);
      }
    };
    for (const item of initialLogData) {
      if (item.eventTimes) {
        item.eventTimes.forEach(include);
        continue;
      }
      include(item.time);
      include(item.createTime);
      include(item.startTime);
      if (item.startTime !== undefined && item.duration !== undefined)
        include(item.startTime + item.duration);
    }
    const hasData = Number.isFinite(first) && Number.isFinite(last);
    const span = hasData ? last - first : TOTAL_DURATION;
    const duration = Math.max(
      minWindow,
      Math.min(
        maxWindow,
        hasData ? (span > 0 ? span * 1.1 : 1) : TOTAL_DURATION * 1.5,
      ),
    );
    const center = hasData ? first + span / 2 : TOTAL_DURATION / 2;
    return { start: center - duration / 2, duration };
  }, [manual, initialLogData, minWindow, maxWindow]);
  const { start: viewStart, duration: viewDuration } = fitted;
  type Change = number | ((previous: number) => number);
  const updateWindow = useCallback(
    (field: keyof Window, value: Change) => {
      setManual((previous) => {
        const base = previous ?? fitted;
        const next = typeof value === "function" ? value(base[field]) : value;
        return { ...base, [field]: next };
      });
    },
    [fitted],
  );
  const setViewStart = useCallback(
    (value: Change) => updateWindow("start", value),
    [updateWindow],
  );
  const setViewDuration = useCallback(
    (value: Change) => updateWindow("duration", value),
    [updateWindow],
  );
  const [isDragging, setIsDragging] = useState(false);
  const [internalTemporalCursor, setInternalTemporalCursor] = useState<
    number | null
  >(null);

  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const lastClientX = useRef(0);
  const lastTarget = useRef<Element | null>(null);
  const isMouseOver = useRef(false);
  const animationFrameRef = useRef<number | null>(null);

  // Cursor state
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorTime, setCursorTime] = useState(0);
  const [showMagnet, setShowMagnet] = useState(false);

  const activeTemporalCursor = temporalCursor ?? internalTemporalCursor;

  const timeToPercent = useCallback(
    (time: number) => ((time - viewStart) / viewDuration) * 100,
    [viewStart, viewDuration],
  );

  const ticks = useMemo(() => {
    const markers: { time: number; label: string }[] = [];
    // Keep the ruler bounded at every zoom scale, including hours and years.
    // Generate a regular scale for the available space. Hiding arbitrary
    // fractions of a dense desktop scale made the mobile ruler uneven.
    const tickCount = Math.max(2, Math.min(10, Math.floor(plotWidth / 44)));
    const rawInterval = viewDuration / tickCount;
    const magnitude = 10 ** Math.floor(Math.log10(rawInterval));
    const interval =
      [1, 2, 5, 10].find((n) => n * magnitude >= rawInterval)! * magnitude;

    const viewEnd = viewStart + viewDuration;
    // At narrow widths the previous tick may be hidden. Use absolute labels
    // so a half-second mark at 1.5s never reads as "+500ms" without its 1s.
    const milliseconds = Math.max(Math.abs(viewStart), Math.abs(viewEnd)) < 1;
    const formatTickLabel = (seconds: number) =>
      milliseconds
        ? Number((seconds * 1000).toPrecision(15)) + "ms"
        : seconds + "s";

    const firstMarkerTime = Math.floor(viewStart / interval) * interval;
    const lastMarkerTime = Math.ceil(viewEnd / interval) * interval;

    const count = Math.min(
      12,
      Math.round((lastMarkerTime - firstMarkerTime) / interval),
    );
    for (let index = 0; index <= count; index++) {
      const time = firstMarkerTime + index * interval;
      const roundedTime = Number.parseFloat(time.toPrecision(15));
      const label = formatTickLabel(roundedTime);
      if (label) {
        markers.push({ time: roundedTime, label });
      }
    }
    return markers;
  }, [viewStart, viewDuration, plotWidth]);

  const eventDots = useMemo(() => {
    const events: { time: number; type: string }[] = [];
    const timeSet = new Set<string>();

    const addEvent = (time: number, type: string) => {
      const key = `${time.toFixed(6)}-${type}`;
      if (!timeSet.has(key)) {
        events.push({ time, type });
        timeSet.add(key);
      }
    };

    visibleLogData.forEach((item) => {
      if (item.eventTimes) return;
      if (item.createTime !== undefined) addEvent(item.createTime, "create");
      if (item.startTime !== undefined) addEvent(item.startTime, "start");
      if (item.startTime !== undefined && item.duration !== undefined) {
        addEvent(item.startTime + item.duration, "end");
      }
      if (item.time !== undefined) addEvent(item.time, "event");
    });
    return events.sort((a, b) => a.time - b.time);
  }, [visibleLogData]);

  // Keep grouped streams indexed separately. Flattening them into ruler
  // dots would create a React node per sample, even when zoomed out.
  const streams = useMemo(() => {
    const map = new Map<string, readonly number[]>();
    for (const item of visibleLogData) {
      if (item.eventTimes) map.set(item.id, orderedEventTimes(item.eventTimes));
    }
    return map;
  }, [visibleLogData]);

  // Hover and click must resolve to the same timestamp. A hit on a rendered
  // diamond takes priority over neighboring samples hidden by bucketing.
  const pointerTime = useCallback(
    (clientX: number, target: Element | null) => {
      const axis = timelineContainerRef.current;
      if (!axis) return;
      const hit = target && axis.contains(target) ? target : null;
      const row = hit?.closest<HTMLElement>("[data-waterfall-events]");
      const lane = row && streams.get(row.dataset.waterfallEvents!);
      const rect = (row ?? axis).getBoundingClientRect();
      const width = rect.width || axis.offsetWidth;
      if (!width) return;
      const raw =
        viewStart +
        Math.min(1, Math.max(0, (clientX - rect.left) / width)) * viewDuration;
      const exact = hit?.closest<HTMLElement>('[data-slot="timeline-event"]')
        ?.dataset.time;
      if (lane && exact != null) return { time: Number(exact), snapped: true };

      let best: number | undefined;
      let distance = (8 / width) * viewDuration;
      const consider = (time: number) => {
        if (time < viewStart || time > viewStart + viewDuration) return;
        const delta = Math.abs(time - raw);
        if (
          delta <= distance &&
          (delta < distance || best === undefined || time < best)
        ) {
          best = time;
          distance = delta;
        }
      };
      const nearest = (times: readonly number[]) => {
        const i = eventIndex(times, raw);
        if (i > 0) consider(times[i - 1]);
        if (i < times.length) consider(times[i]);
      };
      if (lane) nearest(lane);
      else {
        for (const event of eventDots) consider(event.time);
        for (const times of streams.values()) nearest(times);
      }
      return { time: best ?? raw, snapped: best !== undefined };
    },
    [viewStart, viewDuration, eventDots, streams],
  );

  const updateCursor = useCallback(() => {
    if (!isMouseOver.current) return;
    const point = pointerTime(lastClientX.current, lastTarget.current);
    if (!point) return;
    setCursorTime(point.time);
    setShowMagnet(point.snapped);
    setCursorVisible(true);
  }, [pointerTime]);

  const handlePan = (direction: "left" | "right") => {
    const panAmount = viewDuration * 0.1;
    if (direction === "left") {
      setViewStart((s) => s - panAmount);
    } else {
      setViewStart((s) => s + panAmount);
    }
  };

  const handleZoomDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startDuration = viewDuration;
    const centerTime = viewStart + viewDuration / 2;
    let isDraggingLocal = true;

    setIsDragging(true);

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingLocal) return;

      const deltaX = e.clientX - startX;
      const sensitivity = 0.05;
      const zoomFactor = Math.pow(1.1, deltaX * sensitivity);
      const newDuration = Math.max(
        minWindow,
        Math.min(maxWindow, startDuration * zoomFactor),
      );

      if (Number.isFinite(newDuration)) {
        const newViewStart = centerTime - newDuration / 2;
        setViewDuration(newDuration);
        setViewStart(newViewStart);
      }
    };

    const handleMouseUp = () => {
      isDraggingLocal = false;
      setIsDragging(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleTimelineClick = (
    e: React.MouseEvent,
    select = onTemporalCursorChange,
  ) => {
    const point = pointerTime(e.clientX, e.target as Element);
    if (!point) return;
    if (select) select(point.time);
    else setInternalTemporalCursor(point.time);
  };

  useEffect(() => {
    const timelineEl = timelineContainerRef.current;
    if (!timelineEl) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) return;

      lastClientX.current = e.clientX;
      lastTarget.current = e.target as Element;
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = requestAnimationFrame(updateCursor);
    };

    const handleMouseEnter = () => {
      isMouseOver.current = true;
    };

    const handleMouseLeave = () => {
      isMouseOver.current = false;
      lastTarget.current = null;
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);
      setCursorVisible(false);
    };

    timelineEl.addEventListener("mousemove", handleMouseMove);
    timelineEl.addEventListener("mouseenter", handleMouseEnter);
    timelineEl.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      timelineEl.removeEventListener("mousemove", handleMouseMove);
      timelineEl.removeEventListener("mouseenter", handleMouseEnter);
      timelineEl.removeEventListener("mouseleave", handleMouseLeave);
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);
    };
  }, [updateCursor, isDragging]);

  useEffect(() => {
    if (isMouseOver.current) {
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = requestAnimationFrame(updateCursor);
    }
  }, [viewStart, viewDuration, updateCursor]);

  return {
    viewStart,
    viewDuration,
    timelineContainerRef,
    activeTemporalCursor,
    timeToPercent,
    ticks,
    eventDots,
    streams,
    handlePan,
    handleZoomDragStart,
    handleTimelineClick,
    setViewStart,
    setViewDuration,
    // Cursor state
    cursorVisible,
    cursorTime,
    cursorPosition: timeToPercent(cursorTime),
    cursorLabel: formatDuration(cursorTime),
    showMagnet,
  };
}
