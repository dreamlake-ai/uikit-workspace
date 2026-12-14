# ToolCall

Use ToolCall for one tool attempt. Open a row to inspect its result in the conversation.

## Schema and states

A tool start and its progress use one ID. Update that row when its result arrives. The example shows all seven activity statuses. The failed call and its replacement have different IDs. A missing exit status stays uncertain. A row with no detail has no disclosure.

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `item` | `ChatActivityItem` | Required | Pass the current observation with its conversation-scoped ID, kind, label and status. |
| `children` | `ReactNode` | Omitted | Place a permitted result such as ChatOutput under the call. Otherwise the row uses item.detail. |
| `onSelect` | `(item: ChatActivityItem) => void` | Omitted | Handle selection in the host. Supplying this callback gives the host ownership of detail selection. |

Enter or Space opens the result. Select the row again or press Escape to close it and return focus. Opening stored output is a reading action.

## Smallest example

```tsx
import { ToolCall } from "@dreamlake/uikit";

<ToolCall item={{ id: "unit", kind: "tool", label: "Read unit tests", status: "complete", detail: "18 passed" }} />
```

[State guide](/components/chat/#from-a-record-to-a-view) · [Assembled chat](/components/chat/#assembled-chat)
