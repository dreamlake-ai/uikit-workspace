import { useState } from "react";
import { BookOpenText, ChevronDown, Command, Mic } from "lucide-react";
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
  const [draft, setDraft] = useState("");
  const [permission, setPermission] = useState<"read-only" | "full-access">(
    "read-only",
  );
  return (
    <ChatPanel
      data-chat-specimen=""
      aria-label="PR review panel"
      heading={{
        tabs: {
          tabs: [
            {
              value: "pr-review",
              label: "PR and test review",
              closable: false,
            },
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
          placeholder="Write a message…"
          context="@release"
          contextPlacement="gutter"
          toolbar={
            <ChatComposer.Toolbar namespace="release">
              <button
                type="button"
                className={ChatComposer.toolbarButtonClass()}
                aria-label="Open in-chat slash commands"
                title="Slash commands in this chat"
                disabled
              >
                <Command size={13} aria-hidden />
              </button>
              <button
                type="button"
                className={ChatComposer.toolbarButtonClass()}
                aria-label="Agent instructions"
                title="Agent instructions"
                disabled
              >
                <BookOpenText size={13} aria-hidden />
              </button>
              <ChatComposer.Permissions
                value={permission}
                onChange={setPermission}
              />
              <button
                type="button"
                className={ChatComposer.toolbarButtonClass()}
                aria-label="Voice input"
                title="Voice input"
                disabled
              >
                <Mic size={13} aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Agent model: Default"
                title="Model for this conversation. Applies to future turns."
                disabled
                className="flex h-7 min-w-0 max-w-[140px] items-center gap-1 rounded px-1.5 text-xs text-uikit-muted"
              >
                <span className="truncate">Default</span>
                <ChevronDown size={12} className="shrink-0" aria-hidden />
              </button>
            </ChatComposer.Toolbar>
          }
        />
      }
    >
      <div className="mx-auto grid w-full max-w-xl gap-2 px-3 py-2">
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
      </div>
    </ChatPanel>
  );
}
