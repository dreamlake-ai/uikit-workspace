# ChatContent

Use ChatContent to render viewer-readable Markdown, DreamLake references and layout directives in a message.

## Read a saved report

## Show a known Memo with a local preview

The live renderer recognizes one Memo in the supplied text. The earlier review uses the standard label. Open the release handoff row to read the local excerpt.

## Smallest example

```tsx
import { ChatContent } from "@dreamlake/uikit";

export function SavedReply() {
  return <ChatContent text="See :memo[release-handoff] for the test results." />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `text` | `string` | Required | Readable Markdown. An empty string gives an empty body. |
| `mode` | `"read-only" \| "live"` | `"read-only"` | Only live mode calls the host’s directive renderer. |
| `renderDirective` | `(directive: ChatContentDirective, children: ReactNode) => ReactNode` | Built-in display | Return an authorized element, undefined to use the fallback, or null to omit it. |

ChatContent accepts the three props above. To name a message, apply styling or add an anchor, wrap the content in ChatMessage.

### ChatContentDirective

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `form` | `"inline" \| "leaf" \| "container"` | Parsed | Where the directive appears in the Markdown. |
| `name` | `string` | Parsed | Recognized, normalized name. The memo alias becomes note. |
| `label` | `string` | Parsed | Plain label, or an empty string for a container. |
| `attributes` | `Readonly<Record<string, string>>` | Parsed | Allowed attributes for this directive. |
| `source` | `string` | Parsed | Exact Markdown span for the recognized directive. |

## Read the syntax

| Form | Example | Result |
| --- | --- | --- |
| Inline | `:memo[release-handoff]` | A reference within its paragraph. The `memo` alias resolves to `note`. |
| Leaf | `::artifact[release/ui-report]` on its own line | A reference on its own line. |
| Container | `::::row` around shorter `:::col` blocks | A layout containing ordinary Markdown. Close each block with the same number of colons used to open it. |

Resource names include `note`, `artifact`, `session`, `tmux`, `file`, `video`, `preview`, `bindr`, `asset-reference`, `dashboard`, `experiment`, `project`, `folder`, `task`, `bundle`, `viewer` and `chatgpt-content-reference`. The reader also recognizes `insert`, `delete`, `replace`, `comment`, `color`, `highlight` and `placeholder` annotations. The supported containers are `row`, `col`, `grid` and `tabs`. The default view presents tab content in reading order.

A single newline in prose stays a visible line break. Headings, emphasis, links, lists, blockquotes, fenced code, task lists and tables use the Markdown parser. Escaped directives and directives inside code stay literal. Unknown names, unsupported attributes and unclosed containers stay visible as source. Raw HTML renders as text. Images show their alt text. Links accept safe relative destinations, HTTP, HTTPS and email.

## Interaction

Tab reaches links and Copy code. The code button copies literal fenced text and announces the result. A custom renderer owns the keyboard access and accessible names of its controls.

## Map data to the panel

**Recorded data.** Pass `ChatSourceMessage.text` or the app’s viewer-readable saved `message.text` as `text`. Parsed directives are part of this text. They carry a reference and convey no authority to open it.

**Host and local state.** The Built-in Agent supplies a renderer for recognized live content. Saved Sessions select read-only mode. The host checks permission on each action and supplies all rich resource content. Raw provider payloads and private reasoning do not belong in this prop.

[See the assembled chat.](/components/chat/#assembled-chat)
