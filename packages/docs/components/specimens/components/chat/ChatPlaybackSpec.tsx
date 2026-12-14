import { useState } from "react";
import {
  ChatMessage,
  ChatPlayback,
  type ChatPlaybackProps,
} from "@dreamlake/uikit";

export function ChatPlaybackSpec() {
  const [status, setStatus] = useState<ChatPlaybackProps["status"]>("paused");
  const [open, setOpen] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [speed, setSpeed] = useState(1);
  return (
    <ChatMessage
      role="assistant"
      sender="Assistant"
      source="PR #42 is open. All 18 unit tests passed."
      actions={
        <ChatPlayback
          status={status}
          open={open}
          onOpenChange={setOpen}
          volume={volume}
          onVolumeChange={setVolume}
          speed={speed}
          onCycleSpeed={() => setSpeed(speed === 1 ? 1.5 : 1)}
          onPlay={() => setStatus("playing")}
          onPause={() => setStatus("paused")}
          onResume={() => setStatus("playing")}
          onStop={() => setStatus("idle")}
        />
      }
    />
  );
}
