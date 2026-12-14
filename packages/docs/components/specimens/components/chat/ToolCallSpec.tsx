import { ChatOutput, ToolCall, type ChatActivityItem } from "@dreamlake/uikit";

const calls: ChatActivityItem[] = [
  {
    id: "unit",
    kind: "tool",
    label: "Read unit tests",
    status: "complete",
    detail: "18 passed · 0 failed",
  },
  {
    id: "report-1",
    kind: "tool",
    label: "Read integration report",
    status: "failed",
    detail: "The report expired.",
  },
  {
    id: "report-2",
    kind: "tool",
    label: "Read replacement report",
    status: "running",
    progress: "Checking the latest run",
  },
  {
    id: "coverage",
    kind: "tool",
    label: "Read coverage",
    status: "uncertain",
    detail: "The saved record contains no exit status.",
  },
  {
    id: "previous",
    kind: "tool",
    label: "Fetch earlier run",
    status: "cancelled",
  },
  { id: "index", kind: "tool", label: "Read job index", status: "interrupted" },
  { id: "export", kind: "tool", label: "Export report", status: "pending" },
];

export function ToolCallSpec() {
  return (
    <div className="grid min-w-0 gap-1">
      {calls.map((item) => (
        <ToolCall key={item.id} item={item}>
          {item.id === "unit" ? (
            <ChatOutput
              title="Unit test report"
              source={'{"passed":18,"failed":0}'}
            >
              18 passed · 0 failed
            </ChatOutput>
          ) : undefined}
        </ToolCall>
      ))}
    </div>
  );
}
