import { CanvasDock, SceneToolbar } from "@dreamlake/uikit";
import { useState } from "react";

export function DockSpec() {
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState("3D");
  const [pan, setPan] = useState(false);
  return (
    <div className="relative grid h-64 w-full place-items-center overflow-hidden rounded-xl bg-uikit-faint">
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
            id: "pan",
            corner: "bottom-right",
            label: "Pan",
            content: (
              <button
                type="button"
                aria-pressed={pan}
                onClick={() => setPan(!pan)}
              >
                Pan
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}
