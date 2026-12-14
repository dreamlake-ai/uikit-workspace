import { useState } from "react";
import {
  AgentDetails,
  AgentTree,
  ChatResource,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const agents: ChatActivityItem[] = [
  {
    id: "tests",
    kind: "agent",
    label: "Test reviewer",
    status: "complete",
    detail: "Checked the latest unit test job.",
  },
  {
    id: "browser",
    kind: "agent",
    label: "Browser reviewer",
    status: "failed",
    detail: "Could not read the expired log.",
  },
];

export function AgentDetailsSpec() {
  const [selected, select] = useState(agents[0]);
  return (
    <div className="grid min-w-0 gap-2">
      <AgentTree items={agents} selectedId={selected.id} onSelect={select} />
      <AgentDetails item={selected}>
        {selected.id === "tests" && (
          <ChatResource title="Unit test report" description="18 passed" />
        )}
      </AgentDetails>
    </div>
  );
}
