# ChatContent

Use ChatContent to show Markdown and DreamLake references in an assistant reply or a saved conversation. Its default view displays resource labels without loading files, opening terminals or contacting a service.

```tsx
import { ChatContent } from '@dreamlake/uikit'

export function SavedReply() {
  return <ChatContent text="Read :memo[release-handoff] for the results." />
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `text` | `string` | Required | The viewer-readable Markdown source. An empty string renders no content. |
| `mode` | `'read-only' \| 'live'` | `'read-only'` | Enables the host's directive renderer only in live mode. |
| `renderDirective` | `(directive: ChatContentDirective, children: ReactNode) => ReactNode` | Built-in display | Supplies a host element for a recognized directive in live mode. Return `undefined` for the default display or `null` to omit it. |

ChatContent has no internal selection, send or approval state. Markdown links use normal browser keyboard behavior. Host controls supply their own accessible name, keyboard behavior and focus handling. Use ChatMessage to name the author and give the message a stable anchor. [ChatMessage and the assembled chat](/components/chat/#chatmessage)

## Read the syntax

| Form | Example | Result |
| --- | --- | --- |
| Inline | `:memo[release-handoff]` | A reference within its paragraph. The `memo` alias resolves to `note`. |
| Leaf | `::artifact[release/ui-report]` on its own line | A reference on its own line. |
| Container | `::::row` around shorter `:::col` blocks | A layout containing ordinary Markdown. Close each block with the same number of colons used to open it. |

Resource names include `note`, `artifact`, `session`, `tmux`, `file`, `video`, `preview`, `bindr`, `asset-reference`, `dashboard`, `experiment`, `project`, `folder`, `task`, `bundle`, `viewer` and `chatgpt-content-reference`. The reader also recognizes `insert`, `delete`, `replace`, `comment`, `color`, `highlight` and `placeholder` annotations. The supported containers are `row`, `col`, `grid` and `tabs`. The default view presents tab content in reading order.

A single newline in prose stays a visible line break. Headings, emphasis, links, lists, blockquotes, fenced code, task lists and tables use the Markdown parser. Escaped directives and directives inside code stay literal. Unknown names, unsupported attributes and unclosed containers stay visible as source. Raw HTML renders as text. Images show their alt text. Links accept safe relative destinations, HTTP, HTTPS and email.

## Connect a live resource

A `ChatContentDirective` supplies `form`, normalized `name`, plain `label`, named `attributes` and the exact `source` span. The second callback argument contains the rendered children of a container. The following host already knows which Memo the user may open.

```tsx
import { ChatContent } from '@dreamlake/uikit'

export function ReviewReply({ openHandoff }: { openHandoff: () => void }) {
  return (
    <ChatContent
      text="Read :memo[release-handoff] for the results."
      mode="live"
      renderDirective={directive => {
        if (directive.name === 'note' && directive.label === 'release-handoff') {
          return <button onClick={openHandoff}>Open release handoff</button>
        }
      }}
    />
  )
}
```

The app checks access again when opening the target. Keep authenticated URLs, upload credentials, resource loading and media playback in that host. For saved content, use the default mode, which ignores the callback. Hosts that support other authoring formats, custom resource widgets or syntax highlighting can supply their existing content renderer through ChatMessage's children.

Fenced code stays literal. **Copy code** writes the code to the clipboard only when the reader activates the button. The status reports whether the copy succeeded.
