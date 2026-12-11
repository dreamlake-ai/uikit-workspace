import { useState } from "react";
import { AgentTree, type ChatActivityItem } from "@dreamlake/uikit";

export function AgentTreeSpec() {
  const [selected, setSelected] = useState<string>();
  const items: ChatActivityItem[] = [
    { id: "lead", kind: "agent", label: "Review lead", status: "running" },
    {
      id: "tests",
      kind: "agent",
      label: "Test reviewer",
      status: "complete",
      parentId: "lead",
    },
  ];
  return (
    <AgentTree
      items={items}
      selectedId={selected}
      onSelect={(agent) => setSelected(agent.id)}
    />
  );
}
