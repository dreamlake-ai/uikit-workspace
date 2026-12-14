# AgentDetails

Use AgentDetails to read a selected agent or tool record in context. Select a reviewer to compare a successful result with a failure.

## Schema and states

The selected observation supplies its label, status and public detail. The successful reviewer has an authorized resource. The failed reviewer has an error explanation. Selection and the return position belong to the host.

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `item` | `ChatActivityItem` | Required | Pass the current observation with its conversation-scoped ID, kind, label and status. |
| `children` | `ReactNode` | Omitted | Append a permitted output or resource. |
| `inline` | `boolean` | false | Use inside an existing disclosure that already names the record. This makes the repeated heading screen-reader only. |
| `onClose` | `() => void` | Omitted | Close from the heading or Escape. Restore focus to the control that selected the record. |

## Smallest example

```tsx
import { AgentDetails } from "@dreamlake/uikit";

<AgentDetails item={{ id: "review", kind: "agent", label: "Test reviewer", status: "complete" }} />
```

[State guide](/components/chat/#from-a-record-to-a-view) · [Assembled chat](/components/chat/#assembled-chat)
