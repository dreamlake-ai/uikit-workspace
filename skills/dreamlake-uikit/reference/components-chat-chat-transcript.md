# ChatTranscript

Use ChatTranscript to group messages and turns in reading order. Put it inside the element that owns scrolling.

## Read a complete turn

## Read an interrupted archive

The final notice comes from the saved record. An interrupted run can still have a readable last message.

## Smallest example

```tsx
import { ChatMessage, ChatTranscript } from "@dreamlake/uikit";

export function ReviewTranscript() {
  return <ChatTranscript label="Release review"><ChatMessage role="assistant" source="All 18 tests passed." /></ChatTranscript>;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` | `string` | `"Conversation"` | Accessible name of the transcript. |
| `children` | `ReactNode` | None | Render messages and turns in their recorded order. |
| `role` | `AriaRole` | `"log"` | Use a named region for an archived reader if appropriate. |
| `aria-live` | `"off" \| "polite" \| "assertive"` | `"off"` | The default avoids announcing a whole transcript on every text update. |

Standard React `div` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The transcript adds no paging or scrolling by itself.

## Interaction

Tab moves through controls in the messages. Announce a short change with a separate status when needed.

## Map data to the panel

**Recorded data.** A source plugin returns `ChatSourceView.messages` with `id`, `role` and `text`. Use stable IDs for message keys and pass the role and text to ChatMessage. Combine activity with the owning turn only when that link is known.

**Host and local state.** The Built-in Agent groups display messages into turns. Saved Sessions put a virtual list inside a named transcript. Paging, virtual rows and focus belong to the reader.

[See the assembled chat.](/components/chat/#assembled-chat)
