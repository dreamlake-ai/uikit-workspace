import { useState } from "react";
import { WaterfallTimeline, createUserActions } from "@dreamlake/uikit";

const palettes = [
  ["brand", "Brand", "DreamLake blue marks the current phase."],
  ["outline", "Outline", "Transparent blocks keep the surface visible. A heavier border marks the current phase."],
  ["iris", "Iris", "Blue and violet separate neighbouring phases in a long sequence."],
  ["ember", "Ember", "Amber, coral and rose keep phase colors distinct from blue traces."],
] as const;
const phases = [
  { id: "reach", label: "Reach", start: 0 },
  { id: "pinch", label: "Pinch", start: 1.2 },
  { id: "lift", label: "Lift", start: 2.1 },
  { id: "place", label: "Place", start: 3.9 },
];

export function TimelinePalettes() {
  const [time, seek] = useState(2.65);
  const [single, setSingle] = useState(false);
  const [actions] = useState(() => {
    const log = createUserActions();
    log.record(0.45, "Camera", "Switched to the wrist view");
    log.record(1.72, "Grip", "Closed the left gripper", { opening: "18 mm", hand: "Left" });
    log.record(3.32, "Drag", "Adjusted towel position", { distance: "31 mm" });
    log.record(3.32, "Release", "Stopped dragging");
    log.record(4.6, "Pause");
    // Keep the specimen fixed while comparing all four treatments.
    return { ...log, record: () => {} };
  });
  return (
    <div data-palette-guide="" className="w-full min-w-0 text-uikit-ink" style={{fontFamily:"var(--font-uikit-ui, system-ui)"}}>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={single} onChange={e=>setSingle(e.target.checked)} />
        Show one block with trailing space
      </label>
      {palettes.map(([id, label, note]) => (
        <section key={id} data-sample={id} style={{padding:"18px 0",borderBottom:"1px solid color-mix(in srgb,currentColor 14%,transparent)"}}>
          <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginBottom:6}}>
            <strong style={{fontSize:15}}>{label}</strong>
            <code style={{fontSize:12,opacity:.78}}>blockPalette="{id}"</code>
          </div>
          <div style={{fontSize:13,marginBottom:10}}>{note}</div>
          <WaterfallTimeline
            aria-label={label+" timeline"}
            blockPalette={id}
            userActions={actions}
            phases={single ? [{id:"trial",label:"Trial 01",start:0}] : phases}
            timelinePadding={single ? "clamp(0px, 48%, 100% - 300px)" : undefined}
            duration={5}
            currentTime={time}
            onSeek={seek}
            formatTime={t=>t.toFixed(2)+" s"}
          />
        </section>
      ))}
    </div>
  );
}
