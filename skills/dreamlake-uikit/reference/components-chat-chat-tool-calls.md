# ChatToolCalls

Use this list for a dedicated call inspector. In a Built-in Agent turn, keep updating the tool rows in [ChatActivity](/components/chat/chat-activity/) from the first event. Pass one receipt per attempt. The tool list works on its own, even when the agent shared no reasoning summary.

## Inspect tool calls

Expand **Read sign-in trace** to inspect the recorded input and result. The tool read the file successfully. The sign-in test inside it timed out. Open **Read unit tests** to compare both results.

## Smallest example

```tsx
import { ChatToolCalls } from "@dreamlake/uikit/chat";

<ChatToolCalls calls={[
  {id:"browser", label:"Read browser report", status:"failed", detail:"The report expired."}
]} />
```

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `calls` | `readonly ChatToolCall[]` | Required | Pass the calls in display order. Empty lists render nothing. |
| `defaultOpen` | `boolean` | false | Open the list initially. Each result opens independently. |
| `expanded` | `boolean` | false | Omit the count button when a parent disclosure already supplies it. |

## Call fields

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | `string` | Stable attempt ID. Keep it for status updates and assign a new one to a retry. |
| `label` | `string` | Action shown in the row. |
| `status` | `ChatActivityItem["status"]` | Outcome of the tool operation. |
| `progress` | `string` | Optional text for a running call. |
| `name` | `string` | Optional tool identifier. |
| `latencyMs` | `number` | Recorded elapsed milliseconds, if available. |
| `detail` | `string` | Optional public summary or error. |
| `input` | `string` | Optional authorized argument text. |
| `result` | `string` | Optional authorized output text. |

Pass only information available to the viewer. A saved receipt may contain only a summary. Omit missing fields. The examples use local records and display input and result as plain text.

[Follow a live update](/components/chat/#follow-one-stream) or [group a mixed turn](/components/chat/chat-activity/).
