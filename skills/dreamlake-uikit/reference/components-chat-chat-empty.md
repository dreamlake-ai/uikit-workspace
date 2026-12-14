# ChatEmpty

Use ChatEmpty when a new or saved conversation has no messages. Offer suggestions when the user can start a turn.

## Start a draft from a prompt

## Read an empty archive

A saved panel can explain that no turns were recorded and show a read-only composer.

## Smallest example

```tsx
import { ChatEmpty } from "@dreamlake/uikit";

export function EmptyArchive() {
  return <ChatEmpty title="No saved messages" />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `string` | Unset | Heading and accessible name. The default name without a title is “Suggestions”. |
| `description` | `string` | Unset | Brief explanation under the heading. |
| `prompts` | `readonly ChatPrompt[]` | Empty array | Suggested actions in display order. |
| `onPrompt` | `(id: string) => void` | Unset | Run the selected host action. Without it, supplied prompts are disabled. |
| `children` | `ReactNode` | None | Additional content above the prompt buttons. |

Standard React `section` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events.

### ChatPrompt

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `id` | `string` | Required | Stable identity passed to onPrompt. |
| `label` | `string` | Required | Prompt button text. |
| `icon` | `ReactNode` | Unset | Decorative mark beside the text. |

## Interaction

Prompt buttons support Tab, Enter and Space. The example copies a suggestion into a local draft.

## Map data to the panel

**Host and local state only.** The Built-in Agent chooses starters from the current route and available actions. A host may show this component after a successful empty history read. Loading or a failed request calls for its own status.

[See the assembled chat.](/components/chat/#assembled-chat)
