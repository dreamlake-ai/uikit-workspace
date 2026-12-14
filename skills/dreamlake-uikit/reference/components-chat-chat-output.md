# ChatOutput

Use ChatOutput to show a tool result, its readable source, or both. Put the output near the tool or draft that produced it.

## Switch between a result and JSON

## Read partial output and a missing report

The interrupted output has a literal source only. The expired report has a readable summary only.

## Smallest example

```tsx
import { ChatOutput } from "@dreamlake/uikit";

export function RecordedResult() {
  return <ChatOutput title="Unit tests" source="18 passed" />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `string` | Required | Names the section and its format tabs. |
| `children` | `ReactNode` | None | The result view. Used directly if there is no source. |
| `source` | `string` | Unset | Viewer-readable literal text. Used directly if there is no result. |
| `sourceHeader` | `ReactNode` | None | Host note above the literal source. |
| `renderSource` | `(source: string) => ReactNode` | Built-in preformatted text | Render source with a host highlighter. A custom renderer owns its scrolling. |
| `status` | `string` | Unset | Announce a short observed state. |
| `value` | `ChatOutputView` | Local selection | Controlled view when both representations exist. |
| `defaultValue` | `ChatOutputView` | `"result"` | Initial uncontrolled view. ChatOutputView is "result" or "source". |
| `onValueChange` | `(view: ChatOutputView) => void` | Unset | Receive a tab selection. |
| `resultLabel` | `string` | `"Result"` | Name of the result tab. |
| `sourceLabel` | `string` | `"Source"` | Name of the source tab. |
| `follow` | `boolean` | `false` | Follow appended literal source while its reader is within 24 px of the bottom. |
| `actions` | `ReactNode` | None | Authorized controls beside the title. |

Standard React `section` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The component defines its own `title` and `defaultValue`.

## Interaction

Left and Right switch tabs. Home and End reach the first and last tabs. Source mounts on its first visit and keeps its scroll position when switching tabs.

## Map data to the panel

**Recorded data.** When a tool supplies a public result, its allowed detail may become the result. A missing result, partial success and an interrupted run must keep their original meaning. A tool’s name alone does not supply source text.

**Host and local state.** AgentToolCalls provides authorized search results and allows temporary execution output only in the active view. MemoWritingPreview provides separate draft text. The host owns source filtering, truncation notices and actions. The selected tab and scroll position stay local.

[See the assembled chat.](/components/chat/#assembled-chat)
