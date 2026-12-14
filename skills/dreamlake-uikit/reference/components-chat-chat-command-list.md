# ChatCommandList

Use ChatCommandList under a command or mention input. Keep focus in the input while the user reads or selects a result.

## Choose a command

## Explain an unavailable command

An offline trace stays visible. Enter or a click explains its state without attempting to open it.

## Smallest example

```tsx
import { ChatCommandList } from "@dreamlake/uikit";

export function Commands({ choose }: { choose: (index: number) => void }) {
  return <ChatCommandList label="Commands" rows={[{ key: "report", label: "Open report" }]} selected={0} onPick={choose} />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` | `string` | Required | Accessible name of the listbox. |
| `rows` | `readonly ChatCommandOption[]` | Required | Visible options in host order. |
| `selected` | `number` | Required | Zero-based selected index. The list scrolls that row into view. |
| `onPick` | `(index: number, newTab: boolean) => void` | Required | Request an option. Control-click, Command-click or middle-click sets newTab. |
| `empty` | `ReactNode` | None | Content for a list with no rows. |
| `match` | `string` | Unset | Highlight the first matching part of each label. |
| `hint` | `string` | `"open"` | Default Enter hint for the selected item. |
| `id` | `string` | Unset | Listbox ID. Option IDs use the listbox ID followed by a hyphen and the row index. |
| `dim` | `boolean` | Off | Dim the selected row when results are stale. |

Only the listed list props are accepted. Supply the combobox, query and listbox association in the host.

### ChatCommandOption

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `key` | `string` | Required | Stable option identity. |
| `label` | `string` | Required | Visible result label. |
| `detail` | `string` | Unset | Secondary text such as a path or status. |
| `mono` | `boolean` | Off | Set the label in monospace. |
| `icon` | `ReactNode` | None | Small decorative mark. |
| `metaMono` | `boolean` | Off | Set the detail in monospace. |
| `muted` | `boolean` | Off | Mark an unavailable option. The host guards its action. |
| `hint` | `string` | List hint | Override the selected row’s Enter hint. |
| `altHint` | `string` | Unset | Secondary shortcut hint when there is room. |

## Interaction

The input handles arrow keys, Enter, Escape and composition. Set its `aria-controls` to the listbox ID and `aria-activedescendant` to the selected option ID. A muted option still calls onPick so the host can explain why it is unavailable.

## Map data to the panel

**Host and local state only.** AgentPickList uses this view for the app’s command choices. The host supplies authorized commands, visible results and shortcut semantics. The active index, search text and stale-selection indicator belong to the current picker. Text in a tool result never executes a command.

[See the assembled chat.](/components/chat/#assembled-chat)
