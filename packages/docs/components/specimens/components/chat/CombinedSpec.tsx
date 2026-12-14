import { useState } from "react";
import {
  BookOpenText,
  Command,
  History,
  Eye,
  ShieldAlert,
  Mic,
  PanelLeft,
  Plus,
  SquareArrowOutUpRight,
  X,
} from "lucide-react";
import {
  AgentChatTurn,
  AgentChatToolbar,
  agentChatToolbarButtonClass,
  ChatComposer,
  ChatComposerChoice,
  ChatHistory,
  ChatPanel,
  ChatPanelAction,
  ChatPanelHeader,
  ChatPlayback,
  type ChatPlaybackProps,
  ChatResource,
  ChatTranscript,
  ChatUsage,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const work: ChatActivityItem[] = [
  {
    id: "list",
    kind: "tool",
    label: "List open PRs",
    status: "complete",
    detail: "PR #42 is open. Its unit test report is available.",
  },
  {
    id: "report",
    kind: "tool",
    label: "Read integration report",
    status: "failed",
    detail: "The integration report expired before it could be read.",
  },
];

export function CombinedSpec() {
  const [history, setHistory] = useState(false);
  const [playback, setPlayback] = useState<ChatPlaybackProps["status"]>("idle");
  const [permission, setPermission] = useState("read-only");
  const [volume, setVolume] = useState(0.7);
  const [draft, setDraft] = useState("");
  return (
    <ChatPanel
      data-chat-specimen=""
      followOutput={false}
      aria-label="PR review panel"
      className="mx-auto h-[min(41rem,90svh)] w-full max-w-xl sm:h-[min(38rem,85svh)]"
      view={history ? "history" : "conversation"}
      header={
        <ChatPanelHeader
          actions={
            <>
              <ChatPanelAction
                label="Share conversation"
                icon={<SquareArrowOutUpRight size={15} />}
                disabled
              />
              <ChatPanelAction
                label="Dock conversation"
                icon={<PanelLeft size={15} />}
                disabled
              />
              <ChatPanelAction
                label="Close conversation"
                icon={<X size={15} />}
                disabled
              />
            </>
          }
          leading={
            <>
              <ChatPanelAction
                label="Recent conversations"
                aria-expanded={history}
                icon={<History size={15} />}
                onClick={() => setHistory(!history)}
              />
              <ChatPanelAction
                label="New conversation unavailable in this example"
                icon={<Plus size={15} />}
                disabled
              />
            </>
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
        <>
          <ChatUsage summary="This conversation · 1.0k in · 238 out · 2 calls">
            1,010 input tokens and 238 output tokens were recorded for two
            calls.
          </ChatUsage>
          <ChatComposer
            value={draft}
            onValueChange={setDraft}
            disabled={history}
            placeholder="Write a message…"
            context="@release"
            contextPlacement="gutter"
            toolbar={
              <AgentChatToolbar namespace="release">
                <button
                  type="button"
                  aria-label="Open in-chat slash commands"
                  className={agentChatToolbarButtonClass()}
                  disabled
                >
                  <Command size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Agent instructions"
                  className={agentChatToolbarButtonClass()}
                  disabled
                >
                  <BookOpenText size={13} />
                </button>
                <ChatComposerChoice
                  compact
                  label="Permission level"
                  value={permission}
                  disabled={history}
                  icon={
                    permission === "full" ? (
                      <ShieldAlert size={13} />
                    ) : (
                      <Eye size={13} />
                    )
                  }
                  triggerLabel={`Permissions: ${permission === "full" ? "Full access" : "Read only"}`}
                  triggerClassName={agentChatToolbarButtonClass(
                    permission === "full",
                  )}
                  options={[
                    {
                      value: "read-only",
                      label: "Read only",
                      icon: <Eye size={15} />,
                      description:
                        "Read DreamLake resources and connected accounts. Draft replies in this chat.",
                    },
                    {
                      value: "full",
                      label: "Full access",
                      icon: <ShieldAlert size={15} />,
                      description:
                        "Allow changes, commands on authorized hosts, and actions in connected accounts.",
                    },
                  ]}
                  footer="Applies to your next message. App authorizations, project grants and host permissions still apply."
                  onValueChange={setPermission}
                />
                <button
                  type="button"
                  aria-label="Voice input"
                  className={agentChatToolbarButtonClass()}
                  disabled
                >
                  <Mic size={13} />
                </button>
                <ChatComposerChoice
                  label="Model for this conversation"
                  value="default"
                  options={[{ value: "default", label: "Default" }]}
                  disabled
                />
              </AgentChatToolbar>
            }
          />
        </>
      }
    >
      <ChatTranscript label="PR and test review" className="px-[25px] py-3">
        <AgentChatTurn
          request={{
            sender: "You",
            timestamp: "10:41 AM",
            dateTime: "2026-12-11T10:41:00Z",
            source: "Which PRs are open, and did the tests pass?",
          }}
          activity={{
            items: work,
            label: "Worked · 2 tool calls · 1 failed or uncertain",
          }}
          results={
            <ChatResource
              title="Unit test report"
              description="PR #42 · 18 passed"
              collapsible
            >
              18 unit tests passed. The integration job has a separate report.
            </ChatResource>
          }
          answer={{
            actions: (
              <ChatPlayback
                status={playback}
                onPlay={() => setPlayback("playing")}
                onPause={() => setPlayback("paused")}
                onResume={() => setPlayback("playing")}
                onStop={() => setPlayback("idle")}
                volume={volume}
                onVolumeChange={setVolume}
              />
            ),
            sender: "Assistant",
            timestamp: "10:42 AM",
            dateTime: "2026-12-11T10:42:00Z",
            source:
              "PR #42 is open. All 18 unit tests passed. The integration report expired, so I could not verify that run.",
          }}
        />
      </ChatTranscript>
    </ChatPanel>
  );
}
