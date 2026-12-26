import { CanvasDock, SceneToolbar } from "@dreamlake/uikit";
import { useState } from "react";

export function DockSpec() {
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState("3D");
  const [grid, setGrid] = useState(false);
  return (
    <div className="relative grid h-64 w-full place-items-center overflow-hidden rounded-xl bg-uikit-faint">
      {grid && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
            backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
            backgroundPosition: "center",
          }}
        />
      )}
      <span style={{ transform: `scale(${zoom})` }}>{mode}</span>
      <CanvasDock
        style={{ inset: 12 }}
        items={[
          {
            id: "display",
            corner: "top-left",
            label: "Display",
            content: (
              <div data-canvas-buttons="" role="group" aria-label="Display">
                {["3D", "RGB", "Depth"].map((value) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setMode(value)}
                    aria-pressed={mode === value}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ),
          },
          {
            id: "zoom",
            corner: "top-right",
            label: "Zoom",
            content: (
              <SceneToolbar
                zoom={{ zoom, minZoom: 0.75, maxZoom: 2, onZoom: setZoom }}
                onResetView={() => setZoom(1)}
              />
            ),
          },
          {
            id: "grid",
            corner: "bottom-right",
            label: "Grid",
            content: (
              <button
                type="button"
                aria-pressed={grid}
                onClick={() => setGrid(!grid)}
              >
                Grid
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}
