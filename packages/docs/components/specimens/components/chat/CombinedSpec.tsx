import { useState } from "react";
import { Command } from "lucide-react";
import {
  ChatBubble,
  ChatComposer,
  ChatPanel,
  ChatReply,
  ChatThoughtChain,
  type ChatActivityItem,
} from "@dreamlake/uikit/chat";

const checks: ChatActivityItem[] = [
  { id: "prs", kind: "agent", label: "PR reviewer", status: "complete" },
  {
    id: "open",
    parentId: "prs",
    kind: "tool",
    label: "Check open PRs",
    status: "complete",
    detail: "PR #42 is open.",
  },
  { id: "tests", kind: "agent", label: "Test reviewer", status: "complete" },
  {
    id: "report",
    parentId: "tests",
    kind: "tool",
    label: "Read integration report",
    status: "failed",
    detail:
      "The integration report expired. The unit test report is still available.",
  },
];
export function CombinedSpec() {
  const [tab, setTab] = useState("pr-review");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<Record<string, string[]>>({});
  const draft = drafts[tab] ?? "";
  function setDraft(value: string) {
    setDrafts({ ...drafts, [tab]: value });
  }
  const [permissions, setPermissions] = useState<
    Record<string, "read-only" | "full-access">
  >({});
  return (
    <ChatPanel
      data-chat-specimen=""
      aria-label="PR review panel"
      sessionKey={tab}
      heading={{
        tabs: {
          tabs: [
            {
              value: "pr-review",
              label: "PR and test review",
              closable: false,
            },
            { value: "handoff", label: "Release notes", closable: false },
          ],
          value: tab,
          onValueChange: setTab,
          "aria-label": "Agent conversations",
        },
      }}
      className="mx-auto h-[min(39rem,88svh)] w-full max-w-xl"
      followOutput={false}
      composer={
        <ChatComposer
          value={draft}
          onValueChange={setDraft}
          onSend={() => {
            setSent({ ...sent, [tab]: [...(sent[tab] ?? []), draft] });
            setDraft("");
          }}
          placeholder="Write a message…"
          commands={{
            scopeKey: tab,
            options: [
              {
                name: "summary",
                description: "Draft a request for a release summary",
              },
            ],
            onSelect: () =>
              setDraft("Summarize the release risks for **PR #42**."),
          }}
          context="@release"
          contextPlacement="gutter"
          toolbar={
            <ChatComposer.Toolbar namespace="release">
              <button
                type="button"
                className={ChatComposer.toolbarButtonClass()}
                aria-label="Open in-chat slash commands"
                title="Slash commands in this chat"
                onClick={(event) => {
                  setDraft("/");
                  const input = event.currentTarget
                    .closest("fieldset")
                    ?.querySelector("textarea");
                  requestAnimationFrame(() => input?.focus());
                }}
              >
                <Command size={13} aria-hidden />
              </button>
              <ChatComposer.Permissions
                value={permissions[tab] ?? "read-only"}
                onChange={(value) =>
                  setPermissions({ ...permissions, [tab]: value })
                }
              />
            </ChatComposer.Toolbar>
          }
        />
      }
    >
      <div className="mx-auto grid w-full max-w-xl gap-2 px-3 py-2">
        {tab === "handoff" ? (
          <ChatReply
            sender="Release editor"
            source="I’ve drafted :memo[release-notes]. Which checks should I include before the handoff?"
          />
        ) : (
          <>
            <ChatBubble
              source="Which PRs are open, and did the tests pass?"
              sender="You"
              className="px-0"
            />
            <ChatThoughtChain items={checks} />
            <ChatReply
              sender="PR reviewer"
              className="px-0"
              blocks={[
                {
                  id: "answer",
                  kind: "markdown",
                  text: "**PR #42 is open.** All 18 unit tests passed. The integration result is still unknown.",
                },
                {
                  id: "unit",
                  kind: "result",
                  title: "Unit test report",
                  text: "18 passed · 0 failed",
                  source: "18 passed in 2.4 seconds",
                },
              ]}
            />
          </>
        )}
        {sent[tab]?.map((source, index) => (
          <ChatBubble
            key={index}
            sender="You"
            source={source}
            format="markdown"
          />
        ))}
      </div>
    </ChatPanel>
  );
}
