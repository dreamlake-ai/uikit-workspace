# Chat

## Assembled chat

Read the answer, check the failed tool, or open the unit test result. This example uses local sample records. It opens with a completed review and a read-only composer.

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

Import the `ChatActivityItem` type from `@dreamlake/uikit`. The host validates source data and passes a list in display order. UIKit renders it and sends user selections back to the host.

| Field | Meaning |
| --- | --- |
| `id: string` | Stable key, unique in this conversation. |
| `kind` | One of `agent`, `tool`, `summary`, `approval` or `error`. |
| `label: string` | Name a user can recognize. |
| `status` | One of `running`, `complete`, `failed`, `cancelled`, `uncertain`, `pending` or `interrupted`. |
| `parentId?: string` | Explicit parent ID in this conversation. |
| `detail?: string` | Plain text the viewer is allowed to read. |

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
