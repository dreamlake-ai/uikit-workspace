# ChatMessage

Use ChatMessage to show one author’s message. Keep the original author when you display a saved reply.

## Render a reply

Supply the authorized message as `source` to render its Markdown and enable Copy. Copy writes the original source, including lists and DreamLake directive syntax. Copy announces success to screen readers inside the message footer. If copying fails, the footer shows how to copy the text manually. Optional `onCopyText(text)` replaces the browser clipboard. When a host supplies its own permitted renderer as children, the copy action still uses the original source.

Set `sender`, `timestamp`, `dateTime` and `status` from the actual record. The sender and Copy stay together at the lower right. Showing the timestamp leaves both controls in place. Leave an unknown name or time absent. A long plain user request can expand from its folded bubble. The resource and detail controls in rich content remain reachable.

## Show a rich user request

Supply children to display a block from your own application. This local example lays out two reports in the space the message provides. Copy still uses Morgan’s original request.

## Schema and states

The message record supplies its role, authorized text and recorded origin. An assistant delta extends the existing message block. A final snapshot supplies the settled text. The host can use the status slot to mark streaming or interruption. Only the live host can attach reply and execution-related actions. The panel can still copy an authorized saved source.

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `role` | `"user" \| "assistant" \| "system" \| "tool"` | Required | Use the recorded message role. |
| `source` | `string` | Omitted | Render the original permitted text and use it for Copy. |
| `format` | `"text" \| "markdown"` | Text for user, Markdown otherwise | Set explicitly for known rich user content. |
| `sender` | `string` | Omitted | Show recorded attribution beside Copy. |
| `label` | `string` | Accessible name falls back to sender or role | Name the article; it can also supply the signature in conversation appearance. |
| `appearance` | `"plain" \| "conversation"` | Conversation when sender or source is supplied | Choose the transcript treatment. |
| `timestamp` | `string` | Omitted | Display a formatted recorded time without moving Copy. |
| `dateTime` | `string` | Omitted | Machine-readable value for the time element. |
| `status` | `string` | Omitted | Display the host’s status for this message. |
| `children` | `ReactNode` | Body from source | Override the rendered body and keep the original source for Copy. |
| `attachments` | `ReactNode` | Omitted | Place authorized attachments with the message. |
| `actions` | `ReactNode` | Omitted | Extra actions supplied by the host. Pass only actions allowed in this view. |
| `renderDirective` | `ChatContentProps["renderDirective"]` | Omitted | Render DreamLake directives through a live, authorized renderer. |
| `onCopyText` | `(source: string) => void \| Promise<void>` | Browser clipboard | Copy the original string. Success and failure are announced. |
| `onReply` | `() => void` | Omitted | Enable the live Reply action. |
| `onSpeak` | `() => void` | Omitted | Handle Read aloud or Stop reading. |
| `speaking` | `boolean` | false | Show the active playback action. |
| `onFork` | `() => void` | Omitted | Handle Fork in the live host. |
| `onRewind` | `() => void` | Omitted | Handle Rewind in the live host. |
| `readOnly` | `boolean` | false | Suppress the built-in live actions and live directive renderer. |
| `className` | `string` | Omitted | Add classes to the article. |

Other standard article attributes are forwarded. A long plain-text request folds at 240 pixels. The fold follows the text when the panel width or font size changes. Select **Show all** to open it. Interactive rich content stays reachable.

## Smallest example

```tsx
import { ChatMessage } from "@dreamlake/uikit";

<ChatMessage role="assistant" source="All 18 unit tests passed." />
```

[State guide](/components/chat/#from-a-record-to-a-view) · [Assembled chat](/components/chat/#assembled-chat)
