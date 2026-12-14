# ActivityTimeline

Use ActivityTimeline to keep the work for a turn beside the answer. Open a failed call to see what happened.

## Schema and states

Pass observations in source order. A running tool shows its progress. Failed, pending, uncertain and interrupted work stays visible when folded. A recorded agent parent adds a branch. The example pairs the work with a shareable summary and an explicit error. An empty group renders nothing.

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `items` | `readonly ChatActivityItem[]` | Required | Keep the same ID as a call or agent changes state. |
| `label` | `string` | Derived from items | Replace the heading. By default it counts agents and tools, or reads “Activity”. |
| `defaultOpen` | `boolean` | false | Expand the group initially. The reader controls later changes. |
| `onSelect` | `(item: ChatActivityItem) => void` | Omitted | Handle selection in the host. Supplying this callback gives the host ownership of detail selection. |
| `renderSummary` | `(item: ChatActivityItem) => ReactNode` | Omitted | Render a public summary inside the open group. |
| `renderDetail` | `(item: ChatActivityItem) => ReactNode` | Omitted | Supply an authorized result for this item. Return nothing when the reader has no detail to inspect. |
| `children` | `ReactNode` | Omitted | Append extra authorized content inside the open group. |

Select a row to open its detail in place. Escape closes the detail and restores focus to the original row.

## Smallest example

```tsx
import { ActivityTimeline } from "@dreamlake/uikit";

<ActivityTimeline items={[{ id: "ci", kind: "tool", label: "Check tests", status: "running" }]} />
```

[State guide](/components/chat/#from-a-record-to-a-view) · [Assembled chat](/components/chat/#assembled-chat)
