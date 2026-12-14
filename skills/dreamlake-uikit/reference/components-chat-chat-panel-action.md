# ChatPanelAction

Use ChatPanelAction for a single named icon button in a panel header or composer toolbar.

## Open recent conversations

## Offer available actions

Bookmark changes locally. Sharing is disabled because this example has no share capability.

## Smallest example

```tsx
import { ChatPanelAction } from "@dreamlake/uikit";
import { History } from "lucide-react";

export function HistoryButton({ open }: { open: () => void }) {
  return <ChatPanelAction label="Recent conversations" icon={<History size={15} />} onClick={open} />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `className` | `string` | Unset | Add a class to the underlying button. |
| `label` | `string` | Required | Used for the button’s accessible name and tooltip. |
| `icon` | `ReactNode` | Required | Visible mark. The label supplies its name to assistive technology. |
| `onClick` | `MouseEventHandler<HTMLButtonElement>` | Unset | Run the host action. |
| `variant` | `ButtonVariant` | `"action"` | Choose the underlying Button treatment. |
| `size` | `ButtonSize` | `"sm"` | Choose sm, md or lg. |
| `tone` | `ButtonTone` | `"default"` | Use default, muted or danger for transparent variants. |
| `value` | `boolean` | Unset | Style a selected action. Set aria-pressed for a toggle. |
| `disabled` | `boolean` | `false` | Disable an unavailable action. |
| `loading` | `boolean` | `false` | Show the Button spinner and disable activation. |
| `leftIcon` | `ReactNode` | Unset | Additional leading Button content. Use icon for the action’s main mark. |
| `hoverBg` | `string` | Button style | Override the transparent variant’s hover background. |
| `type` | `"button" \| "submit" \| "reset"` | `"button"` | Native button type. |
| `target` | `string` | Unset | Inherited Button option for links. Has no navigation role on this button. |
| `rel` | `string` | Unset | Inherited Button option for links. Has no navigation role on this button. |

Standard button events and attributes pass through, including `title`, `className`, `aria-expanded`, `aria-controls` and `aria-pressed`. `href`, `asChild` and custom children are excluded from this API. [Button variants and sizes](/components/button/)

## Interaction

Use Tab to reach an enabled button and Enter or Space to activate it. Set `aria-expanded` for a disclosure or `aria-pressed` for a two-state action.

## Map data to the panel

**Host and local state only.** AgentComposer uses panel actions for its window and toolbar commands. The host supplies the capability, accessible label and click handler. No agent record grants permission to share, dock or open history.

[See the assembled chat.](/components/chat/#assembled-chat)
