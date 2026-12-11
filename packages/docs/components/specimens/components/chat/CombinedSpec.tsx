import {
  ActivityTimeline,
  AgentTree,
  ChatComposer,
  ChatMessage,
  ChatTranscript,
  ToolCall,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const agents: ChatActivityItem[] = [
  { id: "lead", kind: "agent", label: "Review lead", status: "complete" },
  {
    id: "prs",
    kind: "agent",
    label: "PR reviewer",
    status: "complete",
    parentId: "lead",
  },
  {
    id: "tests",
    kind: "agent",
    label: "Test reviewer",
    status: "complete",
    parentId: "lead",
  },
];
const calls: ChatActivityItem[] = [
  {
    id: "list",
    kind: "tool",
    label: "List open PRs",
    status: "complete",
    parentId: "prs",
    detail: "PR #42 · Preserve panel focus",
  },
  {
    id: "unit",
    kind: "tool",
    label: "Read unit test results",
    status: "complete",
    parentId: "tests",
    detail: "18 passed · 0 failed",
  },
  {
    id: "report",
    kind: "tool",
    label: "Read integration report",
    status: "failed",
    parentId: "tests",
    detail:
      "The integration report expired. The last recorded unit tests passed.",
  },
];

export function CombinedSpec() {
  return (
    <div
      data-chat-specimen=""
      className="mx-auto w-full max-w-2xl min-w-0 rounded-lg border border-uikit-faint bg-uikit-bg p-3 text-uikit-ink sm:p-5"
    >
      <ChatTranscript label="PR and test review" className="space-y-4">
        <ChatMessage
          role="user"
          label="You"
          className="ml-auto w-fit max-w-[90%] rounded-lg bg-uikit-ink-5 px-3 py-2"
        >
          Which PRs are open, and did the tests pass?
        </ChatMessage>
        <ActivityTimeline
          items={[...agents, ...calls]}
          label="Review activity · 3 agents · 3 tool calls"
        />
        <ChatMessage role="assistant" label="Review lead">
          PR #42 is open. All 18 unit tests passed. The integration report is
          unavailable.
          <ToolCall item={calls[1]} />
        </ChatMessage>
        <AgentTree items={agents} />
      </ChatTranscript>
      <div className="mt-4 border-t border-uikit-faint pt-3">
        <ChatComposer readOnly />
      </div>
    </div>
  );
}
