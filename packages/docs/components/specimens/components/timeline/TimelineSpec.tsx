import { useEffect, useState } from "react";
import { Timeline } from "@dreamlake/uikit";

export function TimelineSpec() {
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
    <div className="w-full max-w-xl">
      <Timeline
        playbackRate={rate}
        onPlaybackRateChange={setRate}
        label="Example clip"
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
