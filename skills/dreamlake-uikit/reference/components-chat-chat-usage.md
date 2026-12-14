# ChatUsage

Use ChatUsage below the transcript to show the conversation’s reported token usage. Include a breakdown when the host has one.

## Inspect partial usage

## Read a summary without a breakdown

This archive identifies two calls but has no recorded token totals. Its usage summary is plain text.

## Smallest example

```tsx
import { ChatUsage } from "@dreamlake/uikit";

export function UsageLine() {
  return <ChatUsage summary="This conversation · 2 calls" />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `summary` | `ReactNode` | Required | Short viewer-readable usage line. It becomes a button when children are present. |
| `children` | `ReactNode` | None | Breakdown shown below the line while expanded. |

ChatUsage accepts only these two props.

## Interaction

Enter or Space toggles the breakdown on a focused usage button. A summary with no breakdown remains part of the reading order.

## Map data to the panel

**Host-provided usage.** AgentConversationUsage reads the active session’s token-usage summary after work ends. It supplies known totals and qualifying text when some calls have no totals. ChatSourceMessage and ChatActivityItem carry no token counts or cost.

**Local state.** Disclosure starts closed. Key the component by session ID to reset this choice when switching conversations.

[See the assembled chat.](/components/chat/#assembled-chat)
