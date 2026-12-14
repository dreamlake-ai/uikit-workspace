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

  const [commandsOpen, setCommandsOpen] = useState(false);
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
              labelContent: "PR #42",
              closable: false,
            },
            { value: "handoff", label: "Release notes", closable: false },
          ],
          value: tab,
          onValueChange: (value) => {
            setCommandsOpen(false);
            setTab(value);
          },
          "aria-label": "Agent conversations",
        },
      }}
      className="mx-auto h-[min(33rem,85svh)] w-full max-w-xl"
      followOutput
      composer={
        <ChatComposer
          maxLength={4000}
          value={draft}
          onValueChange={(text) => {
            setCommandsOpen(false);
            setDraft(text);
          }}
          onSend={() => {
            setSent({ ...sent, [tab]: [...(sent[tab] ?? []), draft] });
            setDraft("");
          }}
          placeholder="Write a message…"
          commands={{
            open: commandsOpen,
            onOpenChange: setCommandsOpen,
            scopeKey: tab,
            options: [
              {
                name: "summary",
                description: "Draft a request for a release summary",
              },
            ],
            onSelect: () =>
              setDraft(
                commandsOpen && draft
                  ? "Summarize the release risks. " + draft
                  : "Summarize the release risks for **PR #42**.",
              ),
          }}
          context="@release"
          contextPlacement="gutter"
          toolbar={
            <ChatComposer.Toolbar namespace="release">
              <button
                type="button"
                className={ChatComposer.toolbarButtonClass(commandsOpen)}
                aria-label="Open in-chat slash commands"
                aria-expanded={commandsOpen}
                title="Slash commands in this chat"
                onClick={() => {
                  setCommandsOpen(true);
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
      <div className="mx-auto grid w-full max-w-xl gap-2 px-[25px] py-2">
        {tab === "handoff" ? (
          <ChatReply
            sender="Release editor"
            source="The release note covers the sign-in fix. Should I include the browser rerun and the unit test totals?"
          />
        ) : (
          <>
            <ChatBubble
              source="Which PRs are open, and did the tests pass?"
              sender="You"
              className="px-0"
            />
            <ChatThoughtChain
              label="2 reviewers · 1 failed tool call"
              items={checks}
            />
            <ChatReply
              sender="PR reviewer"
              className="px-0"
              source="**PR #42 is open.** All 18 unit tests passed. The integration report expired, so rerun sign-in before merging."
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
