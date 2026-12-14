# ChatBubble

Use ChatBubble for a message the user sent. The text sits in a right-aligned bubble with the sender and Copy together underneath.

Compare a short question, a rich resource mention and a long request. Expand the long request to read the whole list.

## Smallest example

```tsx
import { ChatBubble } from "@dreamlake/uikit/chat";

<ChatBubble sender="You" source="Check PR #42." />
```

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `source` | `string` | Omitted | Render the original permitted text and use it for Copy. |
| `format` | `"text" \| "markdown"` | "text" | Set explicitly for known rich user content. |
| `sender` | `string` | Omitted | Show recorded attribution beside Copy. |
| `label` | `string` | Accessible name falls back to sender or role | Name the article; it can also supply the signature in conversation appearance. |
| `timestamp` | `string` | Omitted | Display a formatted recorded time without moving Copy. |
| `dateTime` | `string` | Omitted | Machine-readable value for the time element. |
| `status` | `string` | Omitted | Display the host’s status for this message. |
| `children` | `ReactNode` | Body from source | Override the rendered body and keep the original source for Copy. |
| `attachments` | `ReactNode` | Omitted | Place authorized attachments with the message. |
| `actions` | `ReactNode` | Omitted | Extra actions supplied by the host. Pass only actions allowed in this view. |
| `renderDirective` | `ChatContentProps["renderDirective"]` | Omitted | Render DreamLake directives through a live, authorized renderer. |
| `onCopyText` | `(source: string) => void \| Promise<void>` | Browser clipboard | Copy the original string. Success and failure are announced. |
| `onReply` | `() => void` | Omitted | Enable the live Reply action. |
| `onFork` | `() => void` | Omitted | Handle Fork in the live host. |
| `onRewind` | `() => void` | Omitted | Handle Rewind in the live host. |
| `readOnly` | `boolean` | false | Suppress the built-in live actions and live directive renderer. |
| `className` | `string` | Omitted | Add classes to the article. |

Plain text preserves the punctuation the user typed. Set `format="markdown"` for rich user content that the host recognizes. Copy uses the original source, including directive syntax. The 240 px fold keeps the composer in reach. Links and controls in rich content remain reachable.

[See the assembled chat.](/components/chat/#assembled-chat)
