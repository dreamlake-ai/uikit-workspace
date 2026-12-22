import { useState } from "react";
import { ChatReply, type ChatPlaybackProps } from "@dreamlake/uikit/chat";

// Only expose links the viewer is authorized to follow.
const references = {
  ":memo[release-checklist]": {
    title: "Release checklist",
    href: "/chat/chat-reply/#release-checklist",
  },
  ":artifact[release/sign-in]": {
    title: "Sign-in trace",
    href: "/chat/chat-reply/#sign-in-trace",
  },
};

export function ChatReplySpec() {
  const [status, setStatus] = useState<ChatPlaybackProps["status"]>("idle");
  const [volume, setVolume] = useState(1);
  const [controlsHost, setControlsHost] = useState<HTMLDivElement | null>(null);
  return (
    <>
      <ChatReply
        playback={{
          controlsHost,
          status,
          onPlay: () => setStatus("playing"),
          onPause: () => setStatus("paused"),
          onResume: () => setStatus("playing"),
          onStop: () => setStatus("idle"),
          volume,
          onVolumeChange: setVolume,
        }}
        sender="Release reviewer"
        references={references}
        source={
          "**Hold PR #42.** All 18 unit tests passed, but sign-in stalled for 30 seconds after the redirect.\n\nThe :memo[release-checklist] requires a passing browser run. Inspect :artifact[release/sign-in] before rerunning."
        }
      />
      <div ref={setControlsHost} />
    </>
  );
}
