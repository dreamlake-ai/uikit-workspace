import { useEffect, useRef, useState } from "react";
import { Axis3D, MoveHorizontal, RotateCw } from "lucide-react";
import {
  Checkbox,
  MediaTransport,
  NumberPair,
  NumberPairHead,
  Waterfall,
  useMediaKeys,
  type LogItemType,
  type WaterfallRowContext,
} from "@dreamlake/uikit";

// Dyna topic names. The values and timings here are synthetic.
const phases = [
  { id: "reach", label: "Reach", shortLabel: "Go", start: 0 },
  { id: "grasp", label: "Grasp", shortLabel: "Grip", start: 2 },
  { id: "lift", label: "Lift", start: 4 },
  { id: "release", label: "Release", shortLabel: "Open", start: 8 },
];
const duration = 10;
const channels = [
  {
    key: "gripper",
    suffix: "_normalized",
    unit: "%",
    digits: 0,
    icon: MoveHorizontal,
  },
  { key: "qpos", suffix: "", unit: "rad", digits: 2, icon: RotateCw },
  { key: "ee_pose", suffix: "_abs_se3", unit: "mm", digits: 0, icon: Axis3D },
];

const topics = channels.flatMap((channel) =>
  ["left", "right"].map((side) => {
    const name = channel.key + "_follower_" + side + channel.suffix;
    const label = "/observations/" + name;
    return {
      ...channel,
      label,
      side,
      name,
      command: label.replace("_follower_", "_leader_"),
    };
  }),
);
const rows: LogItemType[] = topics.map((topic, i) => ({
  id: topic.name,
  parentId: null,
  label: topic.label,
  etype: "info",
  startTime: i % 2 ? 0.2 : 0,
  duration: i % 2 ? 9.8 : duration,
  color: i % 2 ? "purple" : "blue",
}));

// Return gripper opening in %, the first joint in rad, or tool height in mm.
function sample(name: string, t: number) {
  const ramp = (start: number, end: number) =>
    Math.min(1, Math.max(0, (t - start) / (end - start)));
  const right = name.includes("_right");
  if (name.startsWith("gripper"))
    return 100 - (right ? 82 : 75) * (ramp(2, 3) - ramp(8, 9));
  if (name.startsWith("qpos"))
    return (right ? -1 : 1) * (0.35 + 0.5 * (ramp(0, 2) - ramp(6, 8)));
  return (right ? 172 : 164) + 235 * (ramp(4, 6) - ramp(6.5, 8));
}

// Scale each measured/target pair together. The duration bar provides the x axis.
function signalTrace(row: LogItemType) {
  const t0 = row.startTime!;
  const span = row.duration!;
  const values = Array.from({ length: 101 }, (_, i) => {
    const t = t0 + (span * i) / 100;
    return [sample(row.id, t - 0.18), sample(row.id, t)];
  });
  const lo = Math.min(...values.flat());
  const hi = Math.max(...values.flat());
  const points = (col: number) =>
    values
      .map(
        (pair, i) => i + "," + (17 - (14 * (pair[col] - lo)) / (hi - lo || 1)),
      )
      .join(" ");
  return (
    <svg
      viewBox="0 0 100 20"
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="none"
      style={{ pointerEvents: "none" }}
    >
      <polyline
        vectorEffect="non-scaling-stroke"
        points={points(0)}
        stroke="var(--np-measured)"
        strokeWidth="1.7"
      />
      <polyline
        vectorEffect="non-scaling-stroke"
        points={points(1)}
        stroke="var(--np-target)"
        strokeWidth="1.4"
        strokeDasharray="3 3"
      />
    </svg>
  );
}
const traces = new Map(rows.map((row) => [row.id, signalTrace(row)]));

function shortName(name: string, { panelWidth }: WaterfallRowContext) {
  const topic = topics.find((t) => t.name === name)!;
  const side = topic.side;
  const signal =
    topic.key === "gripper" ? "Grip" : topic.key === "qpos" ? "J1" : "Z";
  const initial = side[0].toUpperCase();
  if (panelWidth < 142) return initial + (signal === "Grip" ? "g" : signal);
  if (panelWidth < 218) return initial + " " + signal + " " + topic.unit;
  if (panelWidth < 290) return signal + " " + side + " · " + topic.unit;
  const compact =
    topic.key + "…" + side + (panelWidth >= 345 ? topic.suffix : "");
  return (panelWidth < 415 ? compact : name) + " · " + topic.unit;
}

export function DynaTopics() {
  const [time, setTime] = useState(2.6);
  const [playing, setPlaying] = useState(false);
  const [readings, setReadings] = useState(true);
  const controls = useRef<HTMLDivElement>(null);
  const seek = (value: number) =>
    setTime(Math.max(0, Math.min(duration, value)));
  function toggle() {
    if (time === duration) seek(0);
    setPlaying(!playing);
  }
  useMediaKeys(controls, { onTogglePlay: toggle });
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(
      () => setTime((t) => Math.min(duration, t + 0.05)),
      50,
    );
    return () => clearInterval(id);
  }, [playing]);
  useEffect(() => {
    if (time >= duration) setPlaying(false);
  }, [time]);

  return (
    <div data-dyna-topics="" className="flex w-full min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <strong>Dyna · Two arms</strong>
        <label className="flex items-center gap-1">
          <Checkbox checked={readings} onCheckedChange={setReadings} />
          Show readings
        </label>
      </div>
      <div className="h-[318px]">
        <Waterfall
          logData={rows}
          temporalCursor={time}
          onTemporalCursorChange={seek}
          panelWidth={350}
          minPanelWidth={170}
          labelPrefix="auto"
          getIcon={({ id }) => {
            const Icon = topics.find((t) => t.name === id)!.icon;
            return <Icon size={14} />;
          }}
          formatRowLabel={shortName}
          renderRowTrack={(row) => (readings ? traces.get(row.id) : null)}
          renderRowHeader={
            readings
              ? ({ prefix, panelWidth }) => (
                  <NumberPairHead
                    variant="insert"
                    label={<span className="font-uikit-mono">{prefix}</span>}
                    measuredLabel={panelWidth < 226 ? "Now" : "Measured"}
                    targetLabel={panelWidth < 226 ? "Goal" : "Target"}
                  />
                )
              : undefined
          }
          renderRowInsert={
            readings
              ? (row, { time: t }) => {
                  const topic = topics.find((entry) => entry.name === row.id)!;
                  const valid =
                    t != null && t >= row.startTime! && t <= duration;
                  return (
                    <NumberPair
                      label={topic.label + " (" + topic.unit + ")"}
                      variant="insert"
                      precision={topic.digits}
                      title={
                        "Measured " +
                        topic.label +
                        "\nTarget " +
                        topic.command +
                        " (" +
                        topic.unit +
                        ")"
                      }
                      measured={valid ? sample(row.id, t - 0.18) : null}
                      target={valid ? sample(row.id, t) : null}
                    />
                  );
                }
              : undefined
          }
        />
      </div>
      <div tabIndex={0} role="group" aria-label="Dyna timeline" ref={controls}>
        <MediaTransport
          playing={playing}
          onTogglePlay={toggle}
          compact
          timeline={{
            currentTime: time,
            duration,
            segments: phases,
            step: 0.05,
            formatTime: (t) => t.toFixed(2) + "s",
            onSeek: seek,
          }}
        />
      </div>
    </div>
  );
}
