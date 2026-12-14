import {
  ActivityTimeline,
  ReasoningBlock,
  type ChatActivityItem,
} from "@dreamlake/uikit";

const items: ChatActivityItem[] = [
  { id: "review", kind: "agent", label: "Test reviewer", status: "running" },
  {
    id: "checks",
    parentId: "review",
    kind: "tool",
    label: "Read test results",
    status: "running",
    progress: "2 of 4 jobs checked",
  },
  {
    id: "report",
    parentId: "review",
    kind: "tool",
    label: "Read integration report",
    status: "failed",
    detail: "The report expired.",
  },
  {
    id: "summary",
    parentId: "review",
    kind: "summary",
    label: "Public summary",
    status: "complete",
  },
  {
    id: "read-access",
    kind: "error",
    label: "Report access expired",
    status: "failed",
    detail: "The report owner must renew access.",
  },
];

export function ActivityTimelineSpec() {
  return (
    <ActivityTimeline
      items={items}
      defaultOpen
      renderSummary={(item) => (
        <ReasoningBlock
          summary="Checked the unit test report"
          status={item.label}
        />
      )}
    />
  );
}
