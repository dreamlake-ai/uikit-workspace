import { useState } from "react";
import { Button } from "@dreamlake/uikit";
import {
  ChatBubble,
  ChatThink,
  ChatThoughtChain,
  ChatReply,
  type ChatActivityItem,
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
  const calls = new Map<string, ChatActivityItem>();
  let summary = "",
    reply = "";
  for (const event of events.slice(0, step)) {
    if (event.type === "reasoning") summary += event.text;
    if (event.type === "tool_started" || event.type === "tool") {
      const id = event.toolCallId;
      calls.set(id, {
        id,
        kind: "tool",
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
          variant="secondary"
          disabled={!step}
          onClick={() => setStep(step - 1)}
        >
          Back
        </Button>
        <Button size="sm" onClick={() => setStep(last ? 0 : step + 1)}>
          {last ? "Restart" : "Next event"}
        </Button>
        <span role="status" className="text-uikit-12 text-uikit-muted">
          {step ? "Event " + step + " of " + events.length : "POST /agent/chat"}
        </span>
      </div>
      <pre className="m-0 min-h-20 whitespace-pre-wrap rounded-md bg-uikit-ink-5 p-3 font-uikit-mono text-uikit-12 [overflow-wrap:anywhere]">
        {step
          ? "data: " + JSON.stringify(events[step - 1])
          : JSON.stringify(request, null, 2)}
      </pre>
      <ChatBubble sender="You" source={request.message} format="markdown" />
      {summary && (
        <ChatThink
          record={{
            text: summary,
            status: step === 2 ? "streaming" : "complete",
          }}
        />
      )}
      {!!items.length && <ChatThoughtChain items={items} />}
      {reply && (
        <ChatReply
          sender="Assistant"
          status={last ? "Complete" : "Writing…"}
          source={reply}
        />
      )}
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
