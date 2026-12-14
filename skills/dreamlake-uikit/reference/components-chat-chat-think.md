# ChatThink

[See where the summary arrives in a stream](/components/chat/#follow-one-stream).

Use ChatThink for a summary the source explicitly shared. It keeps a short excerpt on one line and opens the full available text in place.

Open a summary with Enter or Space. Escape returns focus to its disclosure. The other examples show a pending, interrupted or withheld summary.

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

A record supplies `text` and a `status` of `streaming`, `complete` or `interrupted`. Set `redacted` or `truncated` when the source reports that part is missing. Keep the original line breaks. When the source sends no summary record, omit the component.

[See the assembled chat.](/components/chat/#assembled-chat)
