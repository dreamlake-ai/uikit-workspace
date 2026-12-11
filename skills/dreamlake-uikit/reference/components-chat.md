# Chat

## Chat panel states

Choose a state or send a sample message. Each call updates independently.
The history example holds the visible turn in place as earlier messages appear.

## Assembled chat

Read the answer below the activity group. Select **Read integration report** to inspect the failure and its recorded agent, or **Read unit test results** to open the passing result. The example starts with a local conversation and a disabled composer.

## Find a component

| Need | Component |
| --- | --- |
| Name the log | [ChatTranscript](#chattranscript) |
| Identify the author | [ChatMessage](#chatmessage) |
| Inspect a turn | [ActivityTimeline](#activitytimeline) |
| Read a public summary | [ReasoningBlock](#reasoningblock) |
| Inspect a tool result | [ToolCall](#toolcall) |
| Follow agent links | [AgentTree](#agenttree) |
| Read the selection | [AgentDetails](#agentdetails) |
| Compose or view saved content | [ChatComposer](#chatcomposer) |

## Activity records

Use `ChatActivityItem` from `@dreamlake/uikit` for the rows a reader can see. In the DreamLake app draft, the Built-in Agent maps its existing tool receipts directly to this type. The saved reader maps the archive data the viewer may read. ActivityTimeline takes the resulting list in display order. ToolCall can display one finished item on its own.

The app also has a proposed replay reducer. It validates `ChatRecordV1` records, uses the session, turn and sequence number to apply each update, and produces the same activity view. `ChatRecordV1` belongs to the app. A UIKit consumer needs only `ChatActivityItem`.

| Field | Type | What the component does with it |
| --- | --- | --- |
| `id` | `string` | Identifies this row within the conversation. Give updates to the same tool call the same ID. A separate attempt gets its own ID. |
| `kind` | `'agent' \| 'tool' \| 'summary' \| 'approval' \| 'error'` | Describes the observation. AgentTree uses agent rows to show who worked. |
| `label` | `string` | Names the agent, call, summary or decision for the reader. |
| `status` | `'running' \| 'complete' \| 'failed' \| 'cancelled' \| 'uncertain' \| 'pending' \| 'interrupted'` | Controls the status text and icon. ActivityTimeline keeps running calls, failures and pending decisions visible when the group is folded. |
| `parentId` | optional `string` | Links to an explicitly identified parent. A tool’s own call ID identifies its updates. A tool’s parent ID can identify the agent that ran it. Omit the link when the source does not identify the parent. |
| `progress` | optional `string` | Shows the latest progress on a running row. Update the existing item by its ID. |
| `detail` | optional `string` | Supplies plain text the reader may inspect. Keep private arguments, execution output and hidden reasoning out of this field. |

### One tool call, two updates

In the assembled example the Test reviewer has ID `tests`. It owns one tool call with ID `report`. The host first shows the call as running. When its result arrives, it replaces that item in place. The failed row stays visible beside the answer. A saved reader can use the same finished item and open its local detail.

```tsx
import { ToolCall, type ChatActivityItem } from '@dreamlake/uikit'

const running: ChatActivityItem = {
  id: 'report',
  kind: 'tool',
  label: 'Read integration report',
  status: 'running',
  parentId: 'tests',
}

const failed: ChatActivityItem = {
  ...running,
  status: 'failed',
  detail: 'The integration report expired.',
}

export function SavedReport() {
  return <ToolCall item={failed} />
}
```

The saved detail opens with Enter, Space or a tap. Selecting it reads the supplied text. Live actions such as retrying a tool or approving a request belong to the authorized host.

## ChatTranscript

Use ChatTranscript to name the message log. Supply ordered messages or your existing list.

Children supply the content. The optional `label` defaults to `Conversation`. Standard div props, including `ref`, `className`, `onScroll` and `id`, pass through. It uses `role="log"` and `aria-live="off"` so each new token does not interrupt speech. The host owns empty and error text, the scroll container, paging and any virtualizer.

[See this part in the assembled chat.](#assembled-chat)

## ChatMessage

Use ChatMessage for one author's content. Keep the original author when you show an archived reply.

Set `role` to `user`, `assistant`, `system` or `tool`. The optional string `label` shows the author. Without a label the role names the article for assistive technology. Pass standard article props, including a stable `id` for a link target. Children can contain sanitized Markdown, code, attachments or resource previews. The host decides what the viewer can open.

[See this part in the assembled chat.](#assembled-chat)

## ActivityTimeline

Use ActivityTimeline to keep work beside the answer. Select a row to inspect its outcome.

Pass `items: readonly ChatActivityItem[]` in display order. The optional `label` replaces the count. `defaultOpen` starts false. The disclosure keeps running agents, pending approvals, failures, interruptions and uncertain results visible. Finished rows share one disclosure. The expanded group keeps the supplied order. Optional `renderSummary(item): ReactNode` replaces a summary row with authorized content and keeps its detail action. Return null or undefined to use the standard row. Closed groups keep interrupted summaries visible as status rows. Optional children follow the ordered rows. A group with only visible rows has a plain heading. Empty input without children renders nothing. Enter or Space toggles the group. Selecting a row opens the fixed-width detail drawer. Escape or Close returns focus to its opener. Supply `renderDetail(item): ReactNode` for richer permitted content or `onSelect(item): void` to handle selection yourself. A status update never opens a closed drawer. Give the timeline a new React key when the conversation changes to reset its local selection.

[See this part in the assembled chat.](#assembled-chat)

## ReasoningBlock

Use ReasoningBlock to show a short public progress summary. Add more public context when it helps explain a decision.

The required string `summary` labels the row. Optional children hold its detail. With children, Enter or Space toggles a disclosure that starts closed. Without children, the summary appears as text. Supply only text approved for the viewer. A redacted or interrupted source can supply a short availability label.

[See this part in the assembled chat.](#assembled-chat)

## ToolCall

Use ToolCall to show what one tool did. Select the row to read its result.

Pass the required `item: ChatActivityItem`. The label and status stay visible. A failed call has a red icon and a text label in both themes. If the item has a detail string, the row opens a local disclosure with Enter, Space or a tap. Text without detail remains a plain row. Optional `onSelect(item): void` takes over the action so you can show the result elsewhere. Keep the same React key for updates and use a new key for a retry.

[See this part in the assembled chat.](#assembled-chat)

## AgentTree

Use AgentTree to see who worked on a request. A branch connects a child to its recorded parent.

Pass `items: readonly ChatActivityItem[]`. The list shows agent records in sibling order. Missing parents and cyclic links produce root rows. Each ID must be unique within the conversation. An empty list has no output. Optional `selectedId` controls the current row. Optional `onSelect(item): void` makes rows keyboard buttons. Tab reaches each selectable row. Enter or Space selects it. The detail drawer uses the same list to switch agents.

[See this part in the assembled chat.](#assembled-chat)

## AgentDetails

Use AgentDetails to explain the selected agent or tool. Its status stays beside its name.

Supply the required `item: ChatActivityItem`. Optional children follow its plain-text detail. Supply `onClose(): void` to add the Close details button. The host owns selection and focus outside this section. ActivityTimeline supplies a focus-managed drawer with room for both the details and the agent list.

[See this part in the assembled chat.](#assembled-chat)

## ChatComposer

Use ChatComposer to place a message input below the transcript. Pass an existing live composer or show the saved view.

Optional children supply the interactive controls. Optional `readOnly` defaults to false and disables the fieldset and makes its children inert when true. Without children the component shows an empty, disabled, read-only textarea with the optional `placeholder`, which defaults to `Saved conversation · read only`. Optional `className` styles the fieldset. The live host owns drafts, multiline input, composition events, attachments, send and stop. Pass only read-only content to a saved view. A component that starts work when it mounts belongs in the live view.

[See this part in the assembled chat.](#assembled-chat)

## Existing parts

The work disclosure uses [Collapsible](reference/components-collapsible.md). Its drawer uses [Drawer](reference/components-drawer.md), its busy glyph uses [Spinner](reference/components-spinner.md), and child rows use the guides described under [Tree View](reference/components-tree-view.md). Hosts with paged history can put [VirtualListFlow](reference/components-virtual-list-flow.md) inside the transcript. Use [Code Block](reference/components-code-block.md) in a permitted detail slot to render source code.
