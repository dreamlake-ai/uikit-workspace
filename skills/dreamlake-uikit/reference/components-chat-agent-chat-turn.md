# AgentChatTurn

Use AgentChatTurn inside a DreamLake conversation to present one request and its outcome. Open a failed call to inspect its result. Files and the reply stay in the conversation when the work folds.

## Supply a turn

| Prop | Type | What the Built-in Agent supplies |
| --- | --- | --- |
| `request` | `Omit<ChatMessageProps, "role"> \| ReactElement \| null` | The user’s message. A message record gets the user role. An existing message view can supply resource chips, speech or other permitted actions. |
| `activity` | `ActivityTimelineProps \| ReactElement \| null` | The turn’s recorded work. Pass items with stable IDs for local disclosures, or the host’s existing activity view for authorized live details. |
| `results` | `ReactNode` | Files, previews or other output produced by this turn. The host supplies these separately from tool receipts. They appear before the answer and stay available when activity folds. |
| `answer` | `Omit<ChatMessageProps, "role"> \| ReactElement \| null` | The assistant’s reply. Update its source as text arrives. |

All four props are optional. Omit the answer while waiting for the first text. Use the same key for later updates to this turn. The component adds no fetches or scroll container. Its child controls keep their usual keyboard behavior. Select an open tool row again or press Escape to close its detail.

Place turns in ChatTranscript. Let ChatPanel or the host’s existing list own scrolling. The assembled panel uses the same turn layout as the Built-in Agent. [See the assembled conversation.](/components/chat/#assembled-chat)
