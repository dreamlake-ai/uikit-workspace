# ChatQuote

Use ChatQuote to keep selected source lines with a draft. Return to the selection or remove it while the draft remains in place.

## Read and remove a selected range

## Read saved source locations

A single line gets a line label. A reference without valid positions retains just the title. Read-only references expose no editing actions.

## Smallest example

```tsx
import { ChatQuote } from "@dreamlake/uikit";

export function SavedQuote() {
  return <ChatQuote title="Release handoff" lines={[8, 10]} readOnly />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `string` | Required | Visible source title. |
| `lines` | `readonly [number, number] \| null` | Unset | One-based inclusive lines. Equal endpoints show one line. Missing or invalid bounds omit the range. |
| `onOpen` | `() => void` | Unset | Add a button to return to these lines. |
| `onRemove` | `() => void` | Unset | Add a separate remove button. |
| `readOnly` | `boolean` | Off | Hide open and remove actions. Keep the source title and valid range. |

Standard React `span` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The title prop names the quote. The component supplies its own contents.

## Interaction

Tab reaches each available action. Enter or Space activates it. Pointer activation preserves focus in the draft. A recorded quote without available actions is a label.

## Map data to the panel

**Host and local state only.** AgentComposer receives the source title, selected line range and source revision from the user’s editor selection. The host retains the selected text, offsets and revision and checks access before navigating to it. A general attachment reference does not supply line numbers.

[See the assembled chat.](/components/chat/#assembled-chat)
