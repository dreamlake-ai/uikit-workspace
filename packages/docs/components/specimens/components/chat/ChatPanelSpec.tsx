import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ActivityTimeline,
  ChatComposer,
  ChatMessage,
  ChatTranscript,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const recent = [
  "Review open pull requests",
  "Inspect the staging run",
  "Prepare release notes",
  "Compare session logs",
  "Review mobile navigation",
  "Check artifact links",
];
const start: ChatActivityItem[] = [
  { id: "read", kind: "tool", label: "Read chat records", status: "running" },
  { id: "review", kind: "agent", label: "Review history", status: "running" },
  {
    id: "mobile",
    kind: "tool",
    label: "Check mobile history",
    status: "running",
    parentId: "review",
  },
];
const progress = start.map(
  (item): ChatActivityItem =>
    item.id === "read"
      ? { ...item, status: "complete" }
      : item.id === "mobile"
        ? { ...item, progress: "Two of three views checked" }
        : item,
);

export function ChatPanelSpec() {
  const [stage, setStage] = useState<
    "empty" | "history" | "parallel" | "progress" | "complete"
  >("empty");
  const [draft, setDraft] = useState("");
  const [question, setQuestion] = useState("");
  const [typed, setTyped] = useState(0);
  const answer =
    "The records match the history view. Each tool kept its own status.";
  useEffect(() => {
    if (stage !== "complete" || typed >= answer.length) return;
    const timer = window.setTimeout(() => setTyped((value) => value + 4), 24);
    return () => window.clearTimeout(timer);
  }, [stage, typed, answer.length]);
  const [older, setOlder] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ element: HTMLElement; top: number }>(null);
  const stageItems =
    stage === "parallel"
      ? start
      : stage === "progress"
        ? progress
        : stage === "complete"
          ? progress.map(
              (item): ChatActivityItem => ({ ...item, status: "complete" }),
            )
          : [];

  function showOlder() {
    const element = viewport.current?.querySelector<HTMLElement>(
      "[data-current-turn]",
    );
    if (older || !element) return;
    anchor.current = { element, top: element.getBoundingClientRect().top };
    setOlder(true);
  }

  useLayoutEffect(() => {
    const mark = anchor.current;
    const scroller = viewport.current;
    if (mark && scroller)
      scroller.scrollTop += mark.element.getBoundingClientRect().top - mark.top;
    anchor.current = null;
  }, [older]);

  function send() {
    if (!draft.trim()) return;
    setQuestion(draft.trim());
    setDraft("");
    setStage("parallel");
  }

  return (
    <div className="mx-auto w-full max-w-2xl rounded-lg border border-uikit-faint bg-uikit-bg p-3">
      <div
        aria-label="Chat panel example"
        role="group"
        className="mb-3 flex flex-wrap gap-1"
      >
        {(
          ["empty", "history", "parallel", "progress", "complete"] as const
        ).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={stage === option}
            className="rounded px-2 py-1 capitalize aria-pressed:bg-uikit-ink-5"
            onClick={() => {
              setStage(option);
              setOlder(false);
            }}
          >
            {option}
          </button>
        ))}
      </div>
      <div
        ref={viewport}
        className="max-h-80 min-h-48 overflow-y-auto"
        style={{ overflowAnchor: "none" }}
        onScroll={(event) => {
          if (event.currentTarget.scrollTop <= 1 && stage === "history")
            showOlder();
        }}
      >
        <ChatTranscript className="space-y-3" label="Example conversation">
          {stage === "empty" && (
            <ul
              aria-label="Recent threads"
              className="grid gap-1 sm:grid-cols-2"
            >
              {recent.map((entry) => (
                <li key={entry}>
                  <button
                    type="button"
                    className="rounded px-2 py-1 text-left hover:bg-uikit-ink-5"
                    onClick={() => {
                      setQuestion(entry);
                      setStage("history");
                    }}
                  >
                    {entry}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {stage === "history" && (
            <>
              {!older && (
                <button
                  type="button"
                  className="rounded px-2 py-1"
                  onClick={showOlder}
                >
                  Earlier messages
                </button>
              )}
              {older && (
                <div className="uikit-chat-older-example">
                  <ChatMessage role="user" label="Tom">
                    Can you check the last run?
                  </ChatMessage>
                  <ChatMessage role="assistant" label="Agent">
                    The last run passed.
                  </ChatMessage>
                </div>
              )}
            </>
          )}
          {stage !== "empty" && (
            <div data-current-turn="" className="space-y-3">
              <ChatMessage role="user" label="You">
                {question ||
                  "Compare the chat records and verify the history view."}
              </ChatMessage>
              {stage === "history" && (
                <ChatMessage role="assistant" label="Agent">
                  The previous review is ready.
                </ChatMessage>
              )}
              {!!stageItems.length && (
                <ActivityTimeline items={stageItems} defaultOpen />
              )}
              {stage === "complete" && (
                <ChatMessage role="assistant" label="Agent">
                  {answer.slice(0, typed)}
                </ChatMessage>
              )}
            </div>
          )}
        </ChatTranscript>
      </div>
      <ChatComposer>
        <form
          className="mt-3 flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <textarea
            aria-label="Sample message"
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            rows={1}
            className="min-h-10 min-w-0 flex-1 resize-y rounded-md border border-uikit-faint bg-uikit-bg px-3 py-2"
          />
          <button
            type="submit"
            className="rounded px-3 py-2"
            disabled={!draft.trim()}
          >
            Send
          </button>
        </form>
      </ChatComposer>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .uikit-chat-older-example { animation: uikit-chat-older-in 180ms ease-out both; }
        }
        @keyframes uikit-chat-older-in {
          from { opacity: 0; filter: blur(4px); transform: translateY(-4px); }
          to { opacity: 1; filter: blur(0); transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
