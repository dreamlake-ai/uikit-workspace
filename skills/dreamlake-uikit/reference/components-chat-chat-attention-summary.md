# ChatAttentionSummary

Use ChatAttentionSummary at the start of a conversation to show work that needs attention across sessions. Switch views to inspect loading, empty, populated and failed reads.

## Schema and states

The host groups authorized pending questions, decisions and failures. Its loading and error states describe the attention feed. A failed feed does not change any tool outcome. A saved item can link to a session only if the host supplies an allowed destination.

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `title` | `string` | What Needs You | Visible heading. |
| `label` | `string` | What needs you | Accessible name of the section. |
| `status` | `"loading" \| "ok" \| "error"` | ok | Choose the loading, result or failed-read view. |
| `groups` | `readonly ChatAttentionGroup[]` | [] | Supply the groups in display order. Empty groups are omitted. |
| `error` | `string` | Omitted | Text announced if the host could not read the feed. |
| `loadingContent` | `ReactNode` | Spinner and Checking… | Replace the default loading indication. |
| `note` | `string` | Omitted | Explain the coverage of a successful read. |
| `onClose` | `() => void` | Omitted | Show the dismiss action. |
| `onAsk` | `() => void` | Omitted | Show the action to ask about the list after a successful read. |

### Group and item fields

| Field | Type | Default | Use |
| --- | --- | --- | --- |
| `group.id` | `string` | Required | Stable group key. |
| `group.label` | `string` | Required | Visible group heading. |
| `group.items` | `readonly ChatAttentionItem[]` | Required | Authorized rows for this page. |
| `group.count` | `number` | Number of items | Total reported by the host. |
| `item.id` | `string` | Required | Stable row key. |
| `item.title` | `string` | Required | Visible row title. |
| `item.kind` | `string` | Omitted | Host category, exposed as a data attribute. |
| `item.detail` | `string` | Omitted | Explain why the row needs attention. |
| `item.at` | `string` | Omitted | Formatted time from the host. |
| `item.href` | `string` | Omitted | Safe destination. A row without one is plain text. |
| `item.action` | `"open" \| "reply"` | Open | Label the link as Open or Reply. |
| `item.icon` | `LucideIcon` | CircleDot | Optional icon for the host category. |

## Smallest example

```tsx
import { ChatAttentionSummary } from "@dreamlake/uikit";

<ChatAttentionSummary status="ok" groups={[]} />
```

[State guide](/components/chat/#from-a-record-to-a-view) · [Assembled chat](/components/chat/#assembled-chat)
