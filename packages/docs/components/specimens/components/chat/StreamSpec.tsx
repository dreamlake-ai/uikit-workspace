import { useEffect, useState } from "react";
import { Button } from "@dreamlake/uikit";
import {
  ChatBubble,
  ChatThink,
  ChatActivity,
  ChatReply,
  type ChatToolCall,
} from "@dreamlake/uikit/chat";

// A shortened local fixture. No request leaves this page.
const request = {
  message: "Can we merge **PR #42**? Check :memo[release-checklist].",
  agentDefinition: null,
  actingNamespace: "demo",
  capabilities: {},
  page: { pathname: "/demo/memos", layouts: [] },
};
const events = [
  {
    type: "context",
    sessionId: "0123456789abcdef01234567",
    turnId: "turn-42",
    actingNamespace: "demo",
  },
  {
    type: "reasoning",
    text: "I’ll compare the checklist with the browser report.",
  },
  { type: "tool_started", toolCallId: "a", name: "dreamlake_note_read" },
  { type: "tool_started", toolCallId: "b", name: "dreamlake_note_file_read" },
  {
    type: "tool",
    toolCallId: "a",
    name: "dreamlake_note_read",
    status: "success",
  },
  {
    type: "tool",
    toolCallId: "b",
    name: "dreamlake_note_file_read",
    status: "error",
    error: "file_not_found",
  },
  { type: "delta", text: "**Wait to merge.** " },
  { type: "delta", text: "18 unit tests passed. " },
  { type: "delta", text: "The browser report is missing." },
  { type: "done" },
] as const;

export function StreamSpec() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === events.length) setPlaying(false);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [playing, step]);
  const captions = [
    "Send a question and a Memo reference",
    "Attach this turn to the session",
    "Show the shared summary",
    "Start reading the checklist",
    "Read the report in parallel",
    "Mark the checklist as read",
    "Keep the missing report visible",
    "Start one reply",
    "Append the unit test result",
    "Append the missing check",
    "Finish the reply",
  ];
  const calls = new Map<string, ChatToolCall>();
  let summary = "",
    reply = "";
  for (const event of events.slice(0, step)) {
    if (event.type === "reasoning") summary += event.text;
    if (event.type === "tool_started" || event.type === "tool") {
      const id = event.toolCallId;
      calls.set(id, {
        id,
        name: event.name,
        label:
          event.name === "dreamlake_note_read"
            ? "Read checklist"
            : "Read browser report",
        status:
          event.type === "tool_started"
            ? "running"
            : event.status === "success"
              ? "complete"
              : "failed",
        ...("error" in event ? { detail: event.error } : {}),
      });
    }
    if (event.type === "delta") reply += event.text;
  }
  const items = [...calls.values()];
  const last = step === events.length;
  return (
    <div className="mx-auto grid w-full max-w-xl min-w-0 gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={() => {
            if (last) setStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause" : last ? "Replay" : "Play"}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={!step}
          onClick={() => {
            setPlaying(false);
            setStep(step - 1);
          }}
        >
          Back
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setPlaying(false);
            setStep(last ? 0 : step + 1);
          }}
        >
          {last ? "Restart" : "Next event"}
        </Button>
        <span role="status" className="text-uikit-12 text-uikit-muted">
          {step ? "Event " + step + " of " + events.length : "POST /agent/chat"}
        </span>
      </div>
      <div>
        <progress
          aria-label="Events received"
          className="block h-1 w-full overflow-hidden rounded-full bg-uikit-ink-5 [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-uikit-accent [&::-moz-progress-bar]:bg-uikit-accent"
          max={events.length}
          value={step}
        />
        <p className="mb-1 mt-3 text-uikit-13 font-medium">{captions[step]}</p>
        <details className="text-uikit-12 text-uikit-muted">
          <summary className="cursor-pointer">
            {step ? "SSE · " + events[step - 1].type : "Request body"}
          </summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-md bg-uikit-ink-5 p-3 font-uikit-mono text-uikit-11 text-uikit-ink [overflow-wrap:anywhere]">
            {step
              ? "data: " + JSON.stringify(events[step - 1])
              : JSON.stringify(request, null, 2)}
          </pre>
        </details>
      </div>
      <div className="grid content-start gap-2 rounded-xl border border-uikit-faint bg-uikit-bg p-4">
        <ChatBubble
          className="p-0"
          sender="You"
          source={request.message}
          format="markdown"
          references={{
            ":memo[release-checklist]": {
              title: "Release checklist",
              href: "/components/chat/chat-reply/#release-checklist",
            },
          }}
        />
        {!summary && (
          <p className="m-0 text-uikit-12 text-uikit-muted">
            {step
              ? "Waiting for the reviewer…"
              : "Press Play to see how the reply arrives."}
          </p>
        )}
        {summary && (
          <ChatActivity
            defaultOpen
            items={[
              {
                id: "summary",
                kind: "summary",
                label: "Thinking",
                status: step === 2 ? "running" : "complete",
              },
              ...items.map((item) => ({ ...item, kind: "tool" as const })),
            ]}
            renderSummary={() => (
              <ChatThink
                expanded
                record={{
                  text: summary,
                  status: step === 2 ? "streaming" : "complete",
                }}
              />
            )}
          />
        )}
        {reply && (
          <ChatReply
            className="p-0"
            sender="Release reviewer"
            status={last ? "Complete" : "Writing…"}
            source={reply}
          />
        )}
      </div>
      {last && (
        <details className="min-w-0 text-uikit-12">
          <summary className="cursor-pointer">Merged view data</summary>
          <pre className="whitespace-pre-wrap [overflow-wrap:anywhere]">
            {JSON.stringify(
              { user: request.message, summary, items, reply },
              null,
              2,
            )}
          </pre>
        </details>
      )}
    </div>
  );
}
