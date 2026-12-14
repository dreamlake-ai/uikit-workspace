# ChatPrompts

Use ChatPrompts to offer a starting question or a follow-up after a reply. The host chooses the available suggestions and handles the selection.

Select a suggestion to place the prompt in the draft. The host can also bind a deliberate selection to an existing send action.

## Follow up after an answer

Choose whether to compare builds or inspect the redirect. Edit the question in the draft and send it locally.

## Smallest example

```tsx
import { ChatPrompts } from "@dreamlake/uikit/chat";

<ChatPrompts prompts={[{ id: "tests", label: "Check the test results" }]} onPrompt={id => console.log(id)} />
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `string` | Unset | Heading and accessible name. The default name without a title is “Suggestions”. |
| `description` | `string` | Unset | Brief explanation under the heading. |
| `prompts` | `readonly ChatPrompt[]` | Empty array | Suggested actions in display order. |
| `onPrompt` | `(id: string) => void` | Unset | Run the selected host action. Without it, supplied prompts are disabled. |
| `children` | `ReactNode` | None | Additional content above the prompt buttons. |

Each prompt has a stable `id` and a readable `label`. Add an optional `icon` for the product action. Enter and Space choose the focused prompt. A read-only host can omit suggestions or show them disabled.

[See the assembled chat.](/components/chat/#assembled-chat)
