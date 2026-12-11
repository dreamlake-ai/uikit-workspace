import {
  ActivityTimeline,
  AgentTree,
  ChatAttentionSummary,
  ChatComposer,
  ChatDecision,
  ChatMessage,
  ChatPanel,
  ChatPanelHeader,
  ChatTranscript,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const work: ChatActivityItem[] = [
  { id: "lead", kind: "agent", label: "Release reviewer", status: "running" },
  {
    id: "web",
    parentId: "lead",
    kind: "agent",
    label: "Web reviewer",
    status: "running",
  },
  {
    id: "browser",
    parentId: "web",
    kind: "agent",
    label: "Browser test reader",
    status: "running",
  },
  {
    id: "api",
    parentId: "lead",
    kind: "agent",
    label: "API reviewer",
    status: "running",
  },
  {
    id: "diff",
    parentId: "api",
    kind: "tool",
    label: "Read API changes",
    status: "running",
    progress: "2 of 4 files checked",
  },
  {
    id: "trace",
    parentId: "browser",
    kind: "tool",
    label: "Read browser traces",
    status: "running",
    progress: "3 of 5 traces checked",
  },
  {
    id: "logs",
    parentId: "browser",
    kind: "tool",
    label: "Download browser log",
    status: "failed",
    detail: "The first download timed out.",
  },
];

export function ParallelSpec() {
  return (
    <ChatPanel
      aria-label="Release checks in progress"
      className="mx-auto h-[34rem] w-full max-w-xl"
      header={<ChatPanelHeader title="Release checks" />}
      composer={
        <ChatComposer
          value=""
          busy
          placeholder="Wait for this review to finish…"
          disabled
        />
      }
    >
      <ChatAttentionSummary
        groups={[
          {
            id: "retries",
            label: "Review requested",
            items: [
              {
                id: "log",
                title: "Browser log retry",
                detail: "One timed-out download needs a decision.",
              },
            ],
          },
        ]}
      />
      <ChatTranscript label="Release checks" className="space-y-3">
        <ChatMessage
          role="user"
          sender="You"
          status="Sent"
          source="Check the API changes and browser results for PR #73."
        />
        <ChatMessage
          role="assistant"
          sender="Release reviewer"
          status="Streaming"
          source="The unit tests passed. I’m still checking the API changes and browser traces."
        />
        <ActivityTimeline items={work} />
        <AgentTree items={work} />
        <ChatDecision
          title="Retry the browser log download?"
          description="The first attempt timed out."
        />
      </ChatTranscript>
    </ChatPanel>
  );
}
