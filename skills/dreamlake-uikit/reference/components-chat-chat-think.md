# ChatThink

[See where the summary arrives in a stream](/components/chat/#follow-one-stream).

In a Built-in Agent turn, place this record inside [ChatActivity](/components/chat/chat-activity/) with `expanded`. For a dedicated summary viewer, use a single **Thinking** disclosure for the summary the provider shared. Append new fragments to the same record so the reader can leave it open while the answer arrives.

The hover background leaves room on both sides of the label and chevron. Press Enter or Space to read the comparison. Escape returns focus to **Thinking**. Use [ChatToolCalls](/components/chat/chat-tool-calls/) for tool results or [ChatActivity](/components/chat/chat-activity/) for a combined turn.

## Smallest example

```tsx
import { ChatThink } from "@dreamlake/uikit/chat";

<ChatThink record={{ text: "Comparing the two reports.", status: "complete" }} />
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `record` | `ChatSharedSummary` | Required | Supplies released text and its availability. |
| `expanded` | `boolean` | `false` | Keep the full summary open within an existing disclosure. |

A record supplies `text` and a `status` of `streaming`, `complete` or `interrupted`. Set `redacted` or `truncated` when the source reports that part is missing. Single line breaks stay visible. A blank line separates paragraphs. The view trims outer whitespace and folds consecutive blank lines into one small gap. When the source sends no summary record, omit the component.

[See the assembled chat.](/components/chat/#assembled-chat)
