import { ChatActivity, type ChatActivityItem } from "@dreamlake/uikit/chat";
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
];
export function ChatActivitySpec() {
  return (
    <ChatActivity brief="Review sign-in checks" items={items} defaultOpen />
  );
}
