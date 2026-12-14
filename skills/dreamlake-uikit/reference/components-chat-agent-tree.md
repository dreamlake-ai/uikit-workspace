# AgentTree

Use AgentTree to show which agents worked in parallel and which agent owns a child. Open the completed reviewer to inspect its report.

## Schema and states

Only agent observations form this tree. Explicit parent IDs connect the test reader to its reviewer. The API reviewer can still be running when a sibling fails. A record whose parent is absent or cyclic remains visible as a root. The host can also pair controlled selection with AgentDetails.

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `items` | `readonly ChatActivityItem[]` | Required | Pass agent observations in source order. Other kinds are filtered out. |
| `selectedId` | `string` | Omitted | Mark the selected row when the host manages selection. |
| `onSelect` | `(item: ChatActivityItem) => void` | Omitted | Handle selection in the host. Supplying this callback gives the host ownership of detail selection. |
| `renderDetail` | `(item: ChatActivityItem) => ReactNode` | Omitted | Supply an authorized result for this item. Return nothing when the reader has no detail to inspect. |

Without an onSelect callback, a row with detail opens in place. Enter and Space activate the focused row. An empty tree renders nothing.

## Smallest example

```tsx
import { AgentTree } from "@dreamlake/uikit";

<AgentTree items={[{ id: "review", kind: "agent", label: "Test reviewer", status: "running" }]} />
```

[State guide](/components/chat/#from-a-record-to-a-view) · [Assembled chat](/components/chat/#assembled-chat)
