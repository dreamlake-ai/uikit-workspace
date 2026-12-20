# ChatBubble

Use ChatBubble for a message the user sent. The text sits in a right-aligned bubble with the sender and Copy together underneath.

The optional attachment slot displays previews supplied by the host. The Built-in Agent composer supports resource references and has no general file upload button. The preview floats beside its file so the other attachments stay in place. Press Escape to dismiss it.

Open **unit-tests.csv** to see the three suite totals or **browser.log** to see when the redirect stalled. Select **Retry** to move the local message from failed to sent, then try Reply. Choose **View source** to inspect the original punctuation. Copy preserves the Markdown, including `:memo[release-checklist]`. Expand the last request to see the whole checklist.

Plain text bubbles hug their text. Markdown bodies use the available message width, including when `source` is supplied for Copy and folding. Set `format="markdown"` for host-rendered rich blocks; decorated `format="text"` bodies retain the plain-text width.

Source-backed requests taller than 240px fold behind **Show all**, including custom `children` supplied by the host. Keep `source` set to the original text for Copy and sizing. Bodies with links, buttons or editor controls stay expanded so those controls remain reachable; replacing a folded body with an editor removes the fold immediately.

## Smallest example

```tsx
import { ChatBubble } from "@dreamlake/uikit/chat";

<ChatBubble sender="You" format="markdown" source="Check **PR #42** against :memo[release-checklist]." />
```

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `source` | `string` | Omitted | Render the original permitted text and use it for Copy. |
| `toggleFormat` | `boolean` | false | Offer View source or Preview Markdown on a live source-backed message. The original text remains available for Copy. |
| `format` | `"text" \| "markdown"` | "text" | Set explicitly for known rich user content. |
| `sender` | `string` | Omitted | Show recorded attribution beside Copy. |
| `avatar` | `ReactNode` | Omitted | Place an authorized avatar and sender together at the left, with actions and Copy at the right. |
| `label` | `string` | Accessible name falls back to sender or role | Name the article; it can also supply the signature in conversation appearance. |
| `timestamp` | `string` | Omitted | Display a formatted recorded time without moving Copy. |
| `dateTime` | `string` | Omitted | Machine-readable value for the time element. |
| `status` | `string` | Omitted | Display the host’s status for this message. |
| `children` | `ReactNode` | Body from source | Override the rendered body and keep the original source for Copy. |
| `attachments` | `ReactNode` | Omitted | Place authorized files above the bubble. Use `ChatBubble.Attachment` with a label, optional kind and preview children. |
| `actions` | `ReactNode` | Omitted | Extra actions supplied by the host. Pass only actions allowed in this view. |
| `references` | `Record<string, { title: string, href: string }>` | Omitted | Map exact directive text to a title and a link this viewer may open. Omit the map for inert previews. |
| `renderDirective` | `ChatContentProps["renderDirective"]` | Omitted | Render DreamLake directives through a live, authorized renderer. |
| `onCopyText` | `(source: string) => void \| Promise<void>` | Browser clipboard | Copy the original string. Success and failure are announced. |
| `onReply` | `() => void` | Omitted | Enable the live Reply action. |
| `onFork` | `() => void` | Omitted | Handle Fork in the live host. |
| `onRewind` | `() => void` | Omitted | Handle Rewind in the live host. |
| `readOnly` | `boolean` | false | Suppress the built-in live actions and live directive renderer. |
| `className` | `string` | Omitted | Add classes to the article. |

Plain text preserves the punctuation the user typed. Set `format="markdown"` for rich user content that the host recognizes. Copy uses the original source, including directive syntax. The built-in Memo badge displays the supplied identifier without fetching anything. Use `references` to provide a resolved title and authorized link. A live `renderDirective` can override the preview. The 240 px fold keeps the composer in reach. Links and controls in rich content remain reachable.

[See the assembled chat.](/chat/#assembled-chat)

Signature actions use icon buttons with a brief hint on hover or keyboard focus. The hint disappears after one second, or immediately on click, Escape or leaving the control. The accessible name stays intact; the hint uses the shared theme-aware Tooltip and does not change the signature's geometry.

The signature groups the avatar, sender name and action buttons together. The timestamp appears centered on its own line below, so it does not separate the name from the actions.

Narrow signatures keep Fork and Copy beside the sender and disclose secondary controls through **More message actions**. Touch targets retain their size; the centered time follows the expanded controls. See the [compact signature examples](/chat/chat-reply/#compact-message-signatures).
