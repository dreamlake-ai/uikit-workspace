import { ChatAttentionSummary } from "@dreamlake/uikit";
export function ChatAttentionSummarySpec() {
  return (
    <ChatAttentionSummary
      groups={[
        {
          id: "input",
          label: "Needs Your Input",
          items: [
            {
              id: "review",
              title: "Review PR 42",
              detail: "A maintainer asked whether to retry the missing test.",
              at: "2 hours ago",
            },
          ],
        },
        {
          id: "failed",
          label: "Failures",
          items: [
            {
              id: "tests",
              title: "Integration report",
              detail: "The report expired.",
            },
          ],
        },
      ]}
      note="Only recorded sessions are included."
    />
  );
}
