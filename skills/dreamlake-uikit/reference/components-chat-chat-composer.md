# ChatComposer

Use ChatComposer for a multiline draft beneath a conversation. Supply the draft and the actions that the user can perform.

## Compose with context and attachments

## Read a running turn or a saved conversation

The first editor shows a running turn. Stop changes only the local example. The saved conversation has a disabled input.

## Smallest example

```tsx
import { useState } from "react";
import { ChatComposer } from "@dreamlake/uikit";

export function Draft() {
  const [text, setText] = useState("");
  return <ChatComposer value={text} onValueChange={setText} />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `value` | `string` | Unset | Controlled draft. With neither value nor children, show the disabled saved input. |
| `onValueChange` | `(value: string) => void` | Unset | Update the host draft as the user types. Required for editing. |
| `onSend` | `() => void` | Unset | Submit a permitted draft while idle. |
| `onStop` | `() => void` | Unset | Stop an outstanding response when the queue action is unavailable. |
| `onQueue` | `() => void` | Unset | Queue an eligible follow-up during submitting or streaming. |
| `status` | `"idle" \| "submitting" \| "streaming"` | Idle, or streaming if busy | Select status text and send, queue or stop controls. |
| `busy` | `boolean` | `false` | Fallback for status. An explicit status takes precedence. |
| `canSend` | `boolean` | Nonblank trimmed value | Override when an attachment alone can be sent. |
| `disabled` | `boolean` | `false` | Disable the fieldset and its actions. |
| `readOnly` | `boolean` | `false` | Make the editor and its action slots inert. |
| `maxLength` | `number` | 8000 | Maximum draft length in the built-in textarea. |
| `sendLabel` | `string` | `"Send message"` | Accessible name for the idle submit action. |
| `placeholder` | `string` | Depends on view | “Write a message…” or “Saved conversation · read only”. |
| `context` | `ReactNode` | None | Context prefix inside the editor. |
| `contextPlacement` | `"first-line" \| "gutter"` | `"first-line"` | Reserve space on the first line or on every line. |
| `toolbar` | `ReactNode` | None | Resource and capability controls above the input. |
| `attachments` | `ReactNode` | None | Chips and quotes above the draft. |
| `actions` | `ReactNode` | None | Controls beside the status and submit action. |
| `beforeInput` | `ReactNode` | None | Content before the editor surface. |
| `overlays` | `ReactNode` | None | Host overlay content outside the editor shell. |
| `menus` | `ReactNode` | None | Inline menu after the textarea. |
| `footer` | `ReactNode` | None | Content below the editor surface. |
| `children` | `ReactNode` | None | Replace the whole editor with a host surface. Read-only and disabled still gate it. |

Standard React `fieldset` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The component excludes native `onChange` and `onSubmit`.

## Interaction

In the built-in textarea, Enter sends or queues through the available callback. Shift+Enter inserts a newline. Enter during input method composition leaves text entry to the input method. A busy turn allows Stop when a follow-up cannot be queued.

## Map data to the panel

**Host and local state only.** AgentConversationView passes a host draft, selected workspace, permission, turn status and action callbacks. The editor can show that a response is running from the host’s active turn state. It cannot derive permission or perform a tool action from that state. Draft text and current input method composition are local until the host submits.

[See the assembled chat.](/components/chat/#assembled-chat)
