import { GripVertical } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  place,
  restore,
  targets,
  type Block,
  type Box,
  type CanvasLayout,
  type Target,
} from "./canvas-layout";

export type CanvasBlock = Block & { label: string; content: ReactNode };
export type CanvasDockProps = {
  items: CanvasBlock[];
  storageKey?: string;
  className?: string;
  style?: CSSProperties;
  /** The space occupied by controls along the two horizontal edges. */
  onInsetsChange?: (top: number, bottom: number) => void;
};
type Drag = { id: string; pointer?: number; index: number };
const empty = { width: 0, height: 0 };
const read = (key?: string) => {
  try {
    if (key) return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    /* Storage may be unavailable in embedded canvases. */
  }
};

/** Dock a control by its grip. A drag never starts on the control itself. */
export function CanvasDock({
  items,
  storageKey,
  className,
  style,
  onInsetsChange,
}: CanvasDockProps) {
  const root = useRef<HTMLDivElement>(null);
  const help = useId();
  const origin = useRef({ x: 0, y: 0 });
  const [saved, setSaved] = useState<CanvasLayout | undefined>();
  const [drag, setDrag] = useState<Drag>();
  const [measure, setMeasure] = useState({
    bounds: empty,
    sizes: new Map<string, Box>(),
  });
  const ids = JSON.stringify(items.map((b) => b.id));
  useLayoutEffect(() => {
    setSaved(read(storageKey));
  }, [storageKey]);
  useLayoutEffect(() => {
    const host = root.current!;
    const nodes = Array.from(
      host.querySelectorAll<HTMLElement>(":scope > [data-canvas-block]"),
    );
    const size = (el: HTMLElement) => ({
      width: el.offsetWidth,
      height: el.offsetHeight,
    });
    const refresh = () => {
      setMeasure({
        bounds: size(host),
        sizes: new Map(nodes.map((el) => [el.dataset.canvasBlock!, size(el)])),
      });
      setDrag(undefined);
    };
    refresh();
    const observer = new ResizeObserver(refresh);
    for (const el of [host, ...nodes]) observer.observe(el);
    return () => observer.disconnect();
  }, [ids]);
  useEffect(() => {
    const cancel = () => setDrag(undefined);
    window.addEventListener("blur", cancel);
    return () => window.removeEventListener("blur", cancel);
  }, []);
  const { bounds, sizes } = measure;
  const layout = restore(items, saved);
  const wrapped = restore(items.map(({ id }) => ({ id, corner: "top-left" })));
  const normal = place(layout, sizes, bounds);
  const active = normal ? layout : wrapped;
  const positions =
    normal ?? place(wrapped, sizes, { ...bounds, height: Infinity });
  const choices = drag ? targets(active, drag.id, sizes, bounds) : [];
  const chosen = drag && choices[drag.index];
  let top = 0,
    bottom = 0;
  for (const [corner, rows] of Object.entries(active)) {
    for (const key of rows.flat()) {
      const rect = positions?.get(key);
      if (!rect) continue;
      if (corner.startsWith("top")) top = Math.max(top, rect.y + rect.height);
      else bottom = Math.max(bottom, bounds.height - rect.y);
    }
  }
  useLayoutEffect(
    () => onInsetsChange?.(top, bottom),
    [onInsetsChange, top, bottom],
  );
  const commit = (to?: Target) => {
    setDrag(undefined);
    if (!to) return;
    setSaved(to.layout);
    try {
      if (storageKey)
        localStorage.setItem(storageKey, JSON.stringify(to.layout));
    } catch {
      /* keep in memory */
    }
  };
  const locate = (x: number, y: number) => {
    const box = root.current!.getBoundingClientRect();
    let nearest = -1,
      best = Infinity;
    choices.forEach(({ rect: r }, i) => {
      const dx = Math.abs(x - box.left - r.x - r.width / 2),
        dy = Math.abs(y - box.top - r.y - r.height / 2);
      const distance = Math.hypot(dx / r.width, dy / r.height);
      if (
        dx <= r.width / 2 + 14 &&
        dy <= r.height / 2 + 14 &&
        distance < best
      ) {
        nearest = i;
        best = distance;
      }
    });
    return nearest;
  };

  return (
    <div
      ref={root}
      data-canvas-dock=""
      className={className}
      style={style}
      data-moving={drag?.id}
    >
      <span hidden id={help}>
        Drag to a slot, or press Space, use the arrow keys to choose a slot and
        Enter to place. Escape cancels.
      </span>
      {items.map(({ id, label, content }) => {
        const rect = positions?.get(id),
          moving = drag?.id === id;
        return (
          <div
            key={id}
            data-canvas-block={id}
            data-moving={moving || undefined}
            style={
              rect ? { left: rect.x, top: rect.y } : { visibility: "hidden" }
            }
          >
            <button
              type="button"
              data-canvas-grip=""
              aria-label={`Move ${label}`}
              aria-pressed={moving}
              aria-describedby={help}
              title={`Drag to move ${label}`}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                origin.current = { x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
                setDrag({ id, pointer: e.pointerId, index: -1 });
              }}
              onPointerMove={(e) => {
                if (moving && drag.pointer === e.pointerId)
                  setDrag({ ...drag, index: locate(e.clientX, e.clientY) });
              }}
              onPointerUp={(e) => {
                if (moving && drag.pointer === e.pointerId)
                  commit(
                    Math.hypot(
                      e.clientX - origin.current.x,
                      e.clientY - origin.current.y,
                    ) < 4
                      ? undefined
                      : choices[locate(e.clientX, e.clientY)],
                  );
              }}
              onLostPointerCapture={() => setDrag(undefined)}
              onPointerCancel={() => setDrag(undefined)}
              // Pointer-down on the next grip can arrive before the old one blurs.
              onBlur={() =>
                setDrag((active) => (active?.id === id ? undefined : active))
              }
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  if (moving) commit(chosen);
                  else setDrag({ id, index: 0 });
                } else if (e.key === "Escape" && moving) {
                  setDrag(undefined);
                } else if (
                  moving &&
                  choices.length &&
                  e.key.startsWith("Arrow")
                ) {
                  const delta = ["ArrowLeft", "ArrowUp"].includes(e.key)
                    ? -1
                    : 1;
                  setDrag({
                    id,
                    index:
                      (drag.index + choices.length + delta) % choices.length,
                  });
                } else return;
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <GripVertical size={13} aria-hidden />
            </button>
            {content}
          </div>
        );
      })}
      {choices.map((to) => (
        <div
          key={to.label}
          data-canvas-slot={to.label}
          data-selected={chosen === to || undefined}
          style={{
            top: to.rect.y,
            left: to.rect.x,
            width: to.rect.width,
            height: to.rect.height,
          }}
        />
      ))}
      <span
        aria-live="polite"
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clipPath: "inset(50%)",
        }}
      >
        {chosen?.label}
      </span>
    </div>
  );
}
