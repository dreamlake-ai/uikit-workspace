import { useState } from "react";
import {
  ChatMessage,
  ChatPlayback,
  type ChatPlaybackProps,
} from "@dreamlake/uikit";

function Reply({
  source,
  state,
}: {
  source: string;
  state: "loading" | "waiting" | "error";
}) {
  const [status, setStatus] = useState<ChatPlaybackProps["status"]>(state);
  const [open, setOpen] = useState(state === "error");
  const [catalogReady, setCatalogReady] = useState(false);
  return (
    <ChatMessage
      role="assistant"
      sender="Assistant"
      source={source}
      actions={
        <ChatPlayback
          status={status}
          open={open}
          onOpenChange={setOpen}
          onPlay={() => setStatus("loading")}
          onStop={() => setStatus("idle")}
          error={
            status === "error"
              ? "Speech is unavailable for this reply."
              : undefined
          }
          optionsError={
            state === "error" && !catalogReady
              ? "Voice list unavailable."
              : undefined
          }
          onRetryOptions={
            state === "error" ? () => setCatalogReady(true) : undefined
          }
          voice={
            catalogReady
              ? {
                  label: "Voice",
                  value: "default",
                  options: [{ value: "default", label: "Default voice" }],
                }
              : undefined
          }
        />
      }
    />
  );
}

export function ChatPlaybackStatesSpec() {
  return (
    <div className="grid min-w-0 gap-4">
      <Reply state="loading" source="PR #42 is open." />
      <Reply
        state="waiting"
        source="The unit tests passed. The integration checks are still running."
      />
      <Reply state="error" source="The integration report has expired." />
    </div>
  );
}
