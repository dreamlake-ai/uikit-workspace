import {
  ChatThink,
  ChatThoughtChain,
  type ChatActivityItem,
} from "@dreamlake/uikit/chat";
const items: ChatActivityItem[] = [
  { id: "api", kind: "agent", label: "API reviewer", status: "complete" },
  {
    id: "list",
    kind: "tool",
    parentId: "api",
    label: "Read open PRs",
    status: "complete",
    detail: "PR #42 is open.",
  },
  { id: "web", kind: "agent", label: "Web reviewer", status: "running" },
  {
    id: "browser",
    kind: "agent",
    parentId: "web",
    label: "Browser test reader",
    status: "running",
  },
  {
    id: "failed",
    kind: "tool",
    parentId: "browser",
    label: "Read integration report",
    status: "failed",
    detail: "The first report link expired.",
  },
  {
    id: "retry",
    kind: "tool",
    parentId: "browser",
    label: "Read replacement report",
    status: "running",
    progress: "Reading check 3 of 5",
  },
  {
    id: "note",
    kind: "summary",
    parentId: "api",
    label: "Review note",
    status: "complete",
  },
];
export function ChatThoughtChainSpec() {
  return (
    <ChatThoughtChain
      items={items}
      defaultOpen
      renderSummary={(item) =>
        item.id === "note" && (
          <ChatThink
            expanded
            record={{
              status: "complete",
              text: "The PR list and the test report cover different checks.",
            }}
          />
        )
      }
    />
  );
}
