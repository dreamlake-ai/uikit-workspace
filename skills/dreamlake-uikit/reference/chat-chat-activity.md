# ChatActivity

Choose the layout when you build the screen. A Built-in Agent conversation uses one `ChatActivity` per turn, even if only a summary or a single tool has arrived so far. Keep its key tied to the turn ID. Updating the rows preserves the reader’s open or closed state.

1. Append shared summary fragments to one record. Render it with [ChatThink](/chat/chat-think/) in `renderSummary` with `expanded`.
2. On `tool_started`, add a row keyed by `toolCallId`. On `tool`, update that row with its outcome and authorized detail. New attempts get new IDs.
3. Append `delta` text to the reply beside the activity. Finish it on `done`. Skip empty activity for a text-only turn.

[Follow one stream](/chat/#follow-one-stream) and collapse the group before the first tool arrives. A dedicated summary viewer can use ChatThink on its own. A dedicated tool inspector can use [ChatToolCalls](/chat/chat-tool-calls/) throughout. The event count never determines which component to mount.

## One turn, one heading

Open **Worked** to see what the reviewer compared. Expand **Read browser report** to see why the check needs a rerun. The reply stays outside the disclosure.

## Parallel agents and a retry

Pass a short public brief to keep the closed heading at one line while tools start and finish. The heading’s hover background extends 8px into each gutter so the label stays aligned with the reply. Each tool occupies one line. A small icon shows its status and a branch connects it to its parent. When the source identifies a parent agent or tool, group its work underneath it. Open **Read integration report** to inspect the failed attempt. The replacement has its own ID.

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
| `brief` | `string` | Omitted | Show one line with this description and the counts. Expand to inspect the tree, including running and failed calls. |
| `defaultOpen` | `boolean` | false | Expand the group initially. The reader controls later changes. |
| `onSelect` | `(item: ChatActivityItem) => void` | Omitted | Handle selection in the host. Supplying this callback gives the host ownership of detail selection. |
| `renderSummary` | `(item: ChatActivityItem) => ReactNode` | Omitted | Render a public summary inline. Supply a separate `detail` or `onSelect` to make the summary interactive. |
| `renderDetail` | `(item: ChatActivityItem) => ReactNode` | Omitted | Supply an authorized result for this item. Return nothing when the reader has no detail to inspect. |
| `children` | `ReactNode` | Omitted | Append extra authorized content inside the open group. |

Each item has `id`, `kind`, `label` and `status`. Supply optional `detail`, public `progress` or an explicit `parentId`. The same attempt keeps its ID as its status changes. Unknown parents stay at the top level. Escape closes detail in place and returns focus to the row.

[See the assembled chat.](/chat/#assembled-chat)
