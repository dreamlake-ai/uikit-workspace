# ChatHistory

Use ChatHistory to select a recent or saved conversation and return to its transcript.

## Select a recent conversation

## Recover an earlier page

Retry reveals a known local archive row. The empty group and error explain which page is missing.

## Smallest example

```tsx
import { ChatHistory } from "@dreamlake/uikit";

export function EmptyHistory() {
  return <ChatHistory groups={[{ id: "today", label: "Today", items: [], emptyText: "No conversations today." }]} />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `groups` | `readonly ChatHistoryGroup[]` | Required | Groups and items in host order. |
| `selectedId` | `string` | Unset | ID of the current conversation. Adds the Current label and aria-current. |
| `onSelect` | `(id: string) => void` | Unset | Select an item. Rows are disabled without this callback. |
| `onBack` | `() => void` | Unset | Adds a Back button and handles Escape. |
| `onLoadMore` | `() => void` | Unset | Adds Load older conversations. Loading disables it and an error hides it. |
| `onRetry` | `() => void` | Unset | Adds Retry next to an error. |
| `loading` | `boolean` | Off | Announce that conversations are loading. |
| `error` | `string` | Unset | Display a host-supplied error. |
| `actions` | `ReactNode` | None | Header actions. |
| `children` | `ReactNode` | None | Extra content between groups and loading, error or paging controls. |
| `id` | `string` | Unset | ID of the section, for example for aria-controls. |
| `label` | `string` | `"Sessions"` | Accessible name of the history region. |

Standard React `section` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The selection callback replaces the native DOM `onSelect`.

### ChatHistoryGroup

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `id` | `string` | Required | Stable group key. |
| `label` | `string` | Required | Visible heading and group name. |
| `items` | `readonly ChatHistoryItem[]` | Required | Items in display order. |
| `actions` | `ReactNode` | None | Controls beside this group’s heading. |
| `emptyText` | `string` | Unset | Text for a group with no rows. |

### ChatHistoryItem

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `id` | `string` | Required | Stable item ID used for selection. |
| `title` | `string` | Required | Visible, viewer-readable conversation title. |
| `description` | `string` | Unset | Secondary summary. |
| `status` | `string` | Unset | Short readable state. A running row falls back to “Running”. |
| `running` | `boolean` | Off | Show a running indicator. |
| `disabled` | `boolean` | Off | Keep an unavailable row visible without activation. |

## Interaction

Up and Down wrap between enabled history rows. Home and End reach the first and last enabled row. Enter or Space selects the focused row.

## Map data to the panel

**Recorded data.** Use a saved session’s ID as the item ID and its viewer-readable title as `title`. An explicit running state can supply `running`. One running tool does not establish the status of every session.

**Host and local state.** AgentSessionList builds groups and paging from the session list. The selected item, row availability, loading, errors and navigation are host state.

[See the assembled chat.](/components/chat/#assembled-chat)
