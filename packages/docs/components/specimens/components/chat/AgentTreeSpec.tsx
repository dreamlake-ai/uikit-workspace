import { AgentTree, type ChatActivityItem } from "@dreamlake/uikit";

export function AgentTreeSpec() {
  const items: ChatActivityItem[] = [
    { id: "lead", kind: "agent", label: "Review lead", status: "running" },
    {
      id: "tests",
      kind: "agent",
      label: "Test reviewer",
      status: "complete",
      parentId: "lead",
      detail: "Checked 18 unit tests.",
    },
  ];
  return <AgentTree items={items} />;
}
