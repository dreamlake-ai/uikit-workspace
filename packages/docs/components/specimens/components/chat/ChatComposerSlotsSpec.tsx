import { useState } from "react";
import { History, Maximize2, Paperclip } from "lucide-react";
import { ChatComposer, ChatPanel } from "@dreamlake/uikit/chat";

export function ChatComposerSlotsSpec() {
  const [draft, setDraft] = useState("");
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  return (
    <ChatPanel
      aria-label="Composer slot example"
      heading={{ title: "Composer slots" }}
      className="mx-auto w-full max-w-xl"
      composer={
        <ChatComposer
          value={draft}
          onValueChange={setDraft}
          onSend={() => {
            setDraft("");
            setRunning(true);
          }}
          onStop={() => setRunning(false)}
          status={running ? "streaming" : "idle"}
          statusLabel={null}
          beforeInput={
            <div className="grid min-h-32 place-items-center text-uikit-13 text-uikit-muted">
              <button
                type="button"
                onClick={() => setDraft("Summarize this source")}
              >
                Summarize this source
              </button>
            </div>
          }
          eyebrowLeading={
            <span>
              {running ? "Reading the selected Memos…" : "GPT-6 · Medium"}
            </span>
          }
          eyebrowTrailing={<span>12k</span>}
          aboveEditor={
            running && (
              <div className="px-1 text-uikit-12 text-uikit-muted">
                Follow-up messages will be queued.
              </div>
            )
          }
          inputTrailing={
            <button
              type="button"
              aria-label={expanded ? "Collapse composer" : "Expand composer"}
              aria-pressed={expanded}
              className="inline-flex size-7 items-center justify-center rounded-md text-uikit-muted hover:bg-uikit-ink-5 focus-visible:outline-2 focus-visible:outline-uikit-accent"
              onClick={() => setExpanded(!expanded)}
            >
              <Maximize2 size={14} aria-hidden />
            </button>
          }
          footerLeading={
            <button
              type="button"
              aria-label="Attach a file"
              className="inline-flex size-7 items-center justify-center rounded-md text-uikit-muted hover:bg-uikit-ink-5 focus-visible:outline-2 focus-visible:outline-uikit-accent"
            >
              <Paperclip size={14} aria-hidden />
            </button>
          }
          footerTrailing={
            <button
              type="button"
              aria-label="Open conversation history"
              aria-pressed={historyOpen}
              className="inline-flex size-7 items-center justify-center rounded-md text-uikit-muted hover:bg-uikit-ink-5 focus-visible:outline-2 focus-visible:outline-uikit-accent"
              onClick={() => setHistoryOpen(!historyOpen)}
            >
              <History size={14} aria-hidden />
            </button>
          }
          placeholder="Write a message…"
        />
      }
    >
      <div className="px-5 py-4 text-uikit-13 text-uikit-muted">
        The composer stays mounted while its slots change.
      </div>
    </ChatPanel>
  );
}
