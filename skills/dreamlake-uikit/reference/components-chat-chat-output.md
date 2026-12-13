# ChatOutput

Use ChatOutput to show a tool result, a partial draft or a recorded response. Give the reader a Source tab when they can inspect the underlying text.

```tsx
import { ChatOutput } from '@dreamlake/uikit'

export function RunResult() {
  return <ChatOutput title="Unit tests" source="31 passed">All checks passed.</ChatOutput>
}
```

Use the result tab for the readable response and the source tab for permitted output text. The selected tab uses the same ink and underline as the Built-in Agent search result.

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `string` | Required | Names the result and its section. |
| `children`, `source` | `ReactNode`, `string` | Optional | Children show the result. Source displays literal, selectable text. Tabs appear when both are available. |
| `status`, `actions` | `string`, `ReactNode` | Optional | Show a recorded state such as “Save unconfirmed” and any available host actions. |
| `value`, `defaultValue`, `onValueChange` | `'result' \| 'source'`, same, `(view: ChatOutputView) => void` | `'result'` | Control the active tab or select an initial tab. When only one view exists it is displayed directly. |
| `resultLabel`, `sourceLabel` | `string` | `'Result'`, `'Source'` | Rename the tabs for the data, such as “Results” and “JSON”. |
| `follow` | `boolean` | `false` | Follows appended source text inside the output. Scrolling up pauses following. Returning to the last 24 pixels resumes it. |
| `sourceHeader`, `renderSource` | `ReactNode`, `(source: string) => ReactNode` | Optional | Add a source note or use a host highlighter for allowed source. A custom source renderer owns its scrolling. |
| Native section props | `ComponentProps<'section'>` | Optional | Supply an anchor, class or accessible description. |

Left and Right switch tabs. Home and End select the first and last tabs. The source view mounts when first selected. Returning to it preserves its scroll position. The source can receive keyboard focus for scrolling. The app supplies allowed text and any redaction or truncation notice. Place ChatOutput in an ActivityTimeline detail or after a message. [See the assembled chat](/components/chat/#assembled-chat).
