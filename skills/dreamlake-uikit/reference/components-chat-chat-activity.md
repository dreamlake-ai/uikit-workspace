# ChatActivity

Use one disclosure when a Built-in Agent turn contains both a shared summary and tool calls. For a summary alone use [ChatThink](/components/chat/chat-think/). For a list of calls use [ChatToolCalls](/components/chat/chat-tool-calls/).

## One turn, one heading

Open **Worked** to see what the reviewer compared. Expand **Read browser report** to see why the check needs a rerun. The reply stays outside the disclosure.

## Parallel agents and a retry

When the source identifies a parent agent, group its work underneath it. Open **Read integration report** to inspect the failed attempt. The replacement has its own ID.

## Smallest example

```tsx
import { ChatActivity } from "@dreamlake/uikit/chat";

<ChatActivity items={[
  { id: "review", kind: "agent", label: "Release reviewer", status: "running" },
  { id: "ci", parentId: "review", kind: "tool", label: "Read browser report", status: "running" }
]} />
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

## Migrating from ChatThoughtChain

`ChatThoughtChain` remains an alias of `ChatActivity`. Rename the import for an existing mixed timeline. For tools alone, pass the tool rows as `calls` to [ChatToolCalls](/components/chat/chat-tool-calls/). Only show a summary supplied by the source.

[See the assembled chat.](/components/chat/#assembled-chat)
