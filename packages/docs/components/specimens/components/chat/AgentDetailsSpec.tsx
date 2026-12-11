import { AgentDetails } from "@dreamlake/uikit";

export function AgentDetailsSpec() {
  return (
    <AgentDetails
      item={{
        id: "tests",
        kind: "agent",
        label: "Test reviewer",
        status: "complete",
        detail: "Checked the latest unit test job.",
      }}
    />
  );
}
