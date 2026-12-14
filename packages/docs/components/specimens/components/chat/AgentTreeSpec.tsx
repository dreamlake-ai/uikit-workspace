import {
  AgentTree,
  ChatResource,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const agents: ChatActivityItem[] = [
  { id: "lead", kind: "agent", label: "Review lead", status: "running" },
  {
    id: "tests",
    parentId: "lead",
    kind: "agent",
    label: "Test reviewer",
    status: "complete",
    detail: "Checked 18 unit tests.",
  },
  {
    id: "browser",
    parentId: "tests",
    kind: "agent",
    label: "Browser test reader",
    status: "failed",
    detail: "The integration report expired.",
  },
  {
    id: "api",
    parentId: "lead",
    kind: "agent",
    label: "API reviewer",
    status: "running",
    progress: "Checking two changed files",
  },
  {
    id: "earlier",
    kind: "agent",
    label: "Earlier reviewer",
    status: "uncertain",
  },
];

export function AgentTreeSpec() {
  return (
    <AgentTree
      items={agents}
      renderDetail={(agent) =>
        agent.id === "tests" ? (
          <ChatResource title="Unit test report" description="18 passed" />
        ) : undefined
      }
    />
  );
}
