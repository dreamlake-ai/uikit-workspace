import { ActivityTimeline } from "@dreamlake/uikit";

export function ActivityTimelineSpec() {
  return (
    <ActivityTimeline
      items={[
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
