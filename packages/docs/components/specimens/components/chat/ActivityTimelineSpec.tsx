import { ActivityTimeline } from "@dreamlake/uikit";

export function ActivityTimelineSpec() {
  return (
    <ActivityTimeline
      items={[
        {
          id: "checks",
          kind: "tool",
          label: "Read test results",
          status: "running",
          progress: "2 of 4 jobs checked",
        },
        {
          id: "report",
          kind: "tool",
          label: "Read integration report",
          status: "failed",
          detail: "The report expired.",
        },
      ]}
    />
  );
}
