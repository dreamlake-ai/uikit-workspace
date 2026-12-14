# ChatThoughtChain

[Step through a running call and its receipt](/components/chat/#follow-one-stream). Each new attempt gets its own ID.

ChatThoughtChain groups observable work in one turn. A chain can contain only tool calls. [ChatThink](/components/chat/chat-think/) displays a shared reasoning summary when one exists.

## Inspect tool calls

Open **Read sign-in trace** to inspect the input, duration and returned data. The tool read the file successfully. The test recorded inside it timed out.

## Parallel agents and a retry

Active tools and failures stay visible while the reader inspects an answer.

Open Read integration report to inspect the failed attempt. Its replacement has a separate ID. The browser reader appears under the web reviewer because the source identifies its parent.

## Smallest example

```tsx
import { ChatThoughtChain } from "@dreamlake/uikit/chat";

<ChatThoughtChain items={[{ id: "ci", kind: "tool", label: "Check tests", status: "running" }]} />
```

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

Each item has `id`, `kind`, `label` and `status`. Supply optional `detail`, public `progress` or an explicit `parentId`. The same attempt keeps its ID as its status changes. Unknown parents stay at the top level. Escape closes detail in place and returns focus to the row.

[See the assembled chat.](/components/chat/#assembled-chat)
