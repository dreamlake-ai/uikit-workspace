import { useState } from "react";
import { History, Mic, PanelLeft, Paperclip, Plus } from "lucide-react";
import {
  ActivityTimeline,
  ChatComposer,
  ChatComposerChoice,
  ChatHistory,
  ChatMessage,
  ChatPanel,
  ChatPanelAction,
  ChatPanelHeader,
  ChatResource,
  ChatTranscript,
  ChatUsage,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const work: ChatActivityItem[] = [
  {
    id: "review",
    kind: "agent",
    label: "Release reviewer",
    status: "complete",
  },
  {
    id: "prs",
    parentId: "review",
    kind: "agent",
    label: "PR reviewer",
    status: "complete",
  },
  {
    id: "tests",
    parentId: "review",
    kind: "agent",
    label: "Test reviewer",
    status: "complete",
  },
  {
    id: "list",
    parentId: "prs",
    kind: "tool",
    label: "List open PRs",
    status: "complete",
  },
  {
    id: "unit",
    parentId: "tests",
    kind: "tool",
    label: "Read unit test results",
    status: "complete",
    detail: "18 passed. No tests failed or skipped.",
  },
  {
    id: "report",
    parentId: "tests",
    kind: "tool",
    label: "Read integration report",
    status: "failed",
    detail: "The report expired before the test reviewer could read it.",
  },
];

export function CombinedSpec() {
  const [history, setHistory] = useState(false);
  const [draft, setDraft] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  return (
    <ChatPanel
      data-chat-specimen=""
      followOutput={false}
      aria-label="PR review panel"
      className="mx-auto h-[min(40rem,82svh)] w-full max-w-xl"
      view={history ? "history" : "conversation"}
      header={
        <ChatPanelHeader
          actions={
            <ChatPanelAction
              label="Dock conversation"
              icon={<PanelLeft size={15} />}
              disabled
            />
          }
          tabs={{
            tabs: [
              {
                value: "review",
                label: "PR and test review",
                fitContent: true,
              },
            ],
            value: "review",
            onValueChange: () => setHistory(false),
            leading: (
              <>
                <ChatPanelAction
                  label="Recent conversations"
                  icon={<History size={15} />}
                  onClick={() => setHistory(!history)}
                />
                <ChatPanelAction
                  label="New conversation unavailable in this example"
                  icon={<Plus size={15} />}
                  disabled
                />
              </>
            ),
          }}
        />
      }
      composerInHistory
      history={
        <ChatHistory
          groups={[
            {
              id: "today",
              label: "Today",
              items: [
                {
                  id: "review",
                  title: "PR and test review",
                  description: "Which PRs are open, and did the tests pass?",
                },
              ],
            },
          ]}
          selectedId="review"
          onSelect={() => setHistory(false)}
          onBack={() => setHistory(false)}
        />
      }
      composer={
        <ChatComposer
          value={draft}
          onValueChange={setDraft}
          disabled={history}
          placeholder="Write a message…"
          context="@release"
          toolbar={
            <>
              <span className="inline-flex items-center gap-1 rounded border border-uikit-faint px-2 py-1 text-uikit-11 text-uikit-muted">
                <Paperclip size={13} aria-hidden="true" /> Resources · Release
                review
              </span>
              <ChatPanelAction
                label="Voice input"
                icon={<Mic size={13} />}
                disabled
              />
              <ChatComposerChoice
                label="Model"
                value="default"
                options={[{ value: "default", label: "Default" }]}
                disabled
              />
            </>
          }
        />
      }
    >
      <ChatTranscript label="PR and test review" className="space-y-3">
        <ChatMessage
          role="user"
          sender="You"
          timestamp="10:41 AM"
          dateTime="2026-12-11T10:41:00Z"
          status="Sent"
          source="Which PRs are open, and did the tests pass?"
        />
        <ActivityTimeline items={work} label="Worked · 3 tools · 1 failed" />
        <ChatMessage
          role="assistant"
          sender="Release reviewer"
          timestamp="10:42 AM"
          dateTime="2026-12-11T10:42:00Z"
          source="PR #42 is open. All 18 unit tests passed. The integration report expired, so I could not verify that run."
        />
        <ChatResource
          title="Unit test report"
          description="PR #42 · 18 passed"
          onOpen={() => setReportOpen(!reportOpen)}
        />
        {reportOpen && (
          <p className="text-uikit-13">
            18 unit tests passed. The integration job has a separate report.
          </p>
        )}
        <ChatUsage summary="1,248 tokens">1,010 input · 238 output</ChatUsage>
      </ChatTranscript>
    </ChatPanel>
  );
}
