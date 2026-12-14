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
    label: "List open pull requests",
    status: "complete",
    detail:
      "PR #42 is open against main. Its latest commit changes the session cookie path.",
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
    detail:
      "The report for build 420 expired. The replacement is attached to build 421.",
  },
  {
    id: "retry",
    kind: "tool",
    parentId: "browser",
    label: "Read replacement report",
    status: "running",
    progress: "Check 3 of 5 · Sign-in redirect",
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
              text: "I found the sign-in change in PR #42. I’ll check the new browser run before recommending a merge.",
            }}
          />
        )
      }
    />
  );
}
