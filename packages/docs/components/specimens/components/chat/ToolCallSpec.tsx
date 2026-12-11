import { ToolCall } from "@dreamlake/uikit";

export function ToolCallSpec() {
  return (
    <ToolCall
      item={{
        id: "unit",
        kind: "tool",
        label: "Read unit tests",
        status: "complete",
        detail: "18 passed · 0 failed",
      }}
    />
  );
}
