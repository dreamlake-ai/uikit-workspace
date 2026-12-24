import { useId, useRef, useState } from "react";
import { Grid2X2 } from "lucide-react";
import { SceneToolbar, usePointerDrag, viewKeyDown } from "@dreamlake/uikit";

const initial = { x: 0, y: 0, zoom: 1 };
const limit = (zoom: number) => Math.max(0.5, Math.min(4, zoom));

export const StudioSpec = () => {
  const [view, set] = useState(initial);
  const [pan, setPan] = useState(true);
  const [grid, setGrid] = useState(true);
  const reset = () => set(initial);
  const move = (dx: number, dy: number) =>
    set((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  const start = useRef({ x: 0, y: 0 });
  const { isDragging: _active, ...drag } = usePointerDrag<HTMLDivElement>({
    disabled: !pan,
    onStart(e) {
      e.currentTarget.focus({ preventScroll: true });
      start.current = { x: view.x - e.clientX, y: view.y - e.clientY };
    },
    onDrag(e) {
      const x = e.clientX + start.current.x,
        y = e.clientY + start.current.y;
      set((v) => ({ ...v, x, y }));
    },
  });
  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-uikit-faint">
      <div
        aria-label="Tabletop view. Pan with the arrow keys. Zoom with plus and minus."
        tabIndex={0}
        onKeyDownCapture={(e) =>
          viewKeyDown(e, {
            pan: move,
            zoom: (factor) =>
              set((v) => ({ ...v, zoom: limit(v.zoom * factor) })),
            reset,
          })
        }
        {...drag}
        className="grid h-64 place-items-center outline-offset-[-3px]"
        style={{
          cursor: pan ? "grab" : "default",
          touchAction: pan ? "none" : "auto",
          backgroundImage: grid
            ? "radial-gradient(color-mix(in srgb, currentColor 28%, transparent) .7px, transparent 1px)"
            : undefined,
          backgroundSize: 18 * view.zoom + "px " + 18 * view.zoom + "px",
          backgroundPosition: `calc(50% + ${view.x}px) calc(50% + ${view.y}px)`,
        }}
      >
        <div
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
          }}
        >
          <Tabletop />
        </div>
      </div>
      <SceneToolbar
        className="absolute top-3 right-3"
        zoom={{
          zoom: view.zoom,
          minZoom: 0.5,
          maxZoom: 4,
          onZoom: (zoom) => set((v) => ({ ...v, zoom })),
        }}
        pan={pan}
        onPanChange={setPan}
        onResetView={reset}
      >
        <button
          type="button"
          title="Grid"
          aria-label="Grid"
          aria-pressed={grid}
          onClick={() => setGrid(!grid)}
        >
          <Grid2X2 size={15} />
        </button>
      </SceneToolbar>
    </div>
  );
};

function Tabletop() {
  const id = useId();
  return (
    <svg
      aria-hidden
      width="260"
      height="170"
      viewBox="0 0 260 170"
      style={{ filter: "drop-shadow(2px 6px 5px #1b345530)" }}
    >
      <defs>
        <radialGradient id={id} cx=".42" cy=".35" r=".68">
          <stop stopColor="#502814" />
          <stop offset=".78" stopColor="#783d19" />
          <stop offset="1" stopColor="#ce8844" />
        </radialGradient>
      </defs>
      <g fill="#e3ecfb" stroke="#94adc9" strokeWidth="1.5">
        <circle cx="66" cy="78" r="45" />
        <circle cx="66" cy="78" r="37" fill="#f5f8ff" strokeWidth="1" />
        {[
          [48, 56, 14],
          [74, 68, -6],
          [47, 82, -13],
        ].map(([x, y, angle]) => (
          <rect
            key={x}
            x={x}
            y={y}
            width="20"
            height="20"
            rx="3"
            fill="#fffdf8"
            transform={`rotate(${angle} ${x + 10} ${y + 10})`}
          />
        ))}
        <rect
          x="203"
          y="91"
          width="39"
          height="24"
          rx="11"
          stroke="#afc2d5"
          strokeWidth="8"
          fill="none"
        />
        <circle cx="171" cy="103" r="52" />
        <circle
          cx="171"
          cy="103"
          r="47"
          fill={`url(#${id})`}
          stroke="#fff"
          strokeWidth="4"
        />
        <path
          d="M138 87a36 36 0 0 1 32-21m6 0 5 1"
          fill="none"
          stroke="#ffe6c6"
          opacity=".7"
          strokeLinecap="round"
          strokeWidth="3"
        />
      </g>
    </svg>
  );
}
