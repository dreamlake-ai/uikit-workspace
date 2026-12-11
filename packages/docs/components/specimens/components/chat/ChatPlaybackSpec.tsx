import { useState } from "react";
import { ChatPlayback, type ChatPlaybackProps } from "@dreamlake/uikit";

export function ChatPlaybackSpec() {
  const [status, setStatus] = useState<ChatPlaybackProps["status"]>("paused");
  const [open, setOpen] = useState(true);
  const [volume, setVolume] = useState(0.7);
  return (
    <ChatPlayback
      status={status}
      open={open}
      onOpenChange={setOpen}
      volume={volume}
      onVolumeChange={setVolume}
      onPlay={() => setStatus("playing")}
      onPause={() => setStatus("paused")}
      onResume={() => setStatus("playing")}
      onStop={() => setStatus("idle")}
    />
  );
}
