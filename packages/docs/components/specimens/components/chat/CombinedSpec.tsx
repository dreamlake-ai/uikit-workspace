import { useState, useEffect } from "react";
import { Command, UserRound, Sparkles } from "lucide-react";
import {
  ChatBubble,
  ChatComposer,
  ChatPanel,
  ChatReply,
  ChatActivity,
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
  const { selectedId: tab, panelProps } = ChatPanel.useSessions([
    { id: "pr-review", title: "PR and test review", shortTitle: "PR #42" },
    { id: "handoff", title: "Release notes" },
  ]);
  const [spaces, setSpaces] = useState<Record<string, string>>({});
  const workspace = spaces[tab] ?? "release";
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
  useEffect(() => setCommandsOpen(false), [tab]);
  return (
    <ChatPanel
      data-chat-specimen=""
      aria-label="PR review panel"
      {...panelProps}
      onViewChange={(view) => {
        setCommandsOpen(false);
        panelProps.onViewChange?.(view);
      }}
      className="mx-auto h-[min(33rem,85svh)] w-full max-w-xl"
      followOutput
      composer={
        tab && (
          <ChatComposer
            key={tab}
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
              scopeKey: tab + "/" + workspace,
              options: [
                {
                  name: "summary",
                  description: "Draft a request for a release summary",
                },
                {
                  name: "tests",
                  description: "Compare unit tests with browser checks",
                },
                {
                  name: "trace",
                  description: "Find the redirect in build 421",
                },
              ],
              onSelect: (name) =>
                name === "trace"
                  ? setDraft(
                      "Find the first redirect in the sign-in trace for build 421.",
                    )
                  : name === "tests"
                    ? setDraft(
                        "Compare the unit and browser checks for PR #42.",
                      )
                    : setDraft(
                        commandsOpen && draft
                          ? "Summarize the release risks. " + draft
                          : "Summarize the release risks for **PR #42**.",
                      ),
            }}
            namespace={{
              value: workspace,
              options: [
                { slug: "release", name: "Release engineering" },
                { slug: "qa", name: "Quality assurance" },
              ],
              onChange: (slug) => {
                setSpaces({ ...spaces, [tab]: slug });
                setPermissions({ ...permissions, [tab]: "read-only" });
                setCommandsOpen(false);
              },
            }}
            resources={{
              scopeKey: tab + "/" + workspace,
              options:
                workspace === "release"
                  ? [
                      {
                        id: "checklist",
                        kind: "memo",
                        label: "Release checklist",
                        insertText: ":memo[release-checklist]",
                      },
                    ]
                  : [
                      {
                        id: "trace",
                        kind: "memo",
                        label: "Sign-in trace",
                        insertText: ":memo[qa/sign-in-trace]",
                      },
                    ],
            }}
            toolbar={
              <ChatComposer.Toolbar namespace={workspace}>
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
        )
      }
    >
      <div className="mx-auto grid w-full max-w-xl gap-2 px-[25px] py-2">
        {tab === "handoff" ? (
          <ChatReply
            sender="Release editor"
            avatar={<Sparkles size={16} />}
            source="The release note covers the sign-in fix. Should I include the browser rerun and the unit test totals?"
          />
        ) : (
          <>
            <ChatBubble
              source="Which PRs are open, and did the tests pass?"
              sender="You"
              avatar={<UserRound size={16} />}
              className="px-0"
            />
            <ChatActivity
              label="2 reviewers · 1 failed tool call"
              items={checks}
            />
            <ChatReply
              sender="PR reviewer"
              avatar={<Sparkles size={16} />}
              className="px-0"
              source="**PR #42 is open.** All 18 unit tests passed. The integration report expired, so rerun sign-in before merging."
            />
          </>
        )}
        {sent[tab]?.map((source, index) => (
          <ChatBubble
            key={index}
            sender="You"
              avatar={<UserRound size={16} />}
            source={source}
            format="markdown"
          />
        ))}
      </div>
    </ChatPanel>
  );
}
