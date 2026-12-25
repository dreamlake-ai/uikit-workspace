import { useEffect, useState } from "react";
import { Timeline } from "@dreamlake/uikit";

export function TimelineSpec() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [frame, setFrame] = useState(940);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => setFrame((value) => (value === 960 ? 940 : value + 1)),
      160 / rate,
    );
    return () => clearInterval(timer);
  }, [playing, rate]);
  return (
    <div className="w-full max-w-xl" data-timeline-demo="" data-ready={ready}>
      <Timeline
        playbackRate={rate}
        onPlaybackRateChange={setRate}
        label="Example clip"
        segments={[
          { id: "reach", label: "Reach", shortLabel: "Go", start: 940 },
          { id: "grasp", label: "Grasp", shortLabel: "Grip", start: 945 },
          { id: "lift", label: "Lift", start: 950 },
          { id: "release", label: "Release", shortLabel: "Open", start: 956 },
        ]}
        min={940}
        max={960}
        value={frame}
        onValueChange={setFrame}
        playing={playing}
        onPlayingChange={setPlaying}
        formatValue={(value) => `Frame ${value}`}
      />
    </div>
  );
}
