# ChatResource

Use ChatResource for a file, Memo or report returned by an agent. Open an available result beneath its row or link to its authorized destination.

## Inspect a returned report

## Separate a link from an unavailable file

The reference link has a destination. The expired trace remains a static row with a readable explanation.

## Smallest example

```tsx
import { ChatResource } from "@dreamlake/uikit";

export function ReportRow() {
  return <ChatResource title="Build 301" collapsible>18 unit tests passed.</ChatResource>;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `string` | Required | Readable result name. |
| `description` | `string` | Unset | Secondary status, caption or explanation. |
| `kind` | `string` | Unset | Short resource type. |
| `icon` | `ReactNode` | File icon | Decorative mark beside the resource. |
| `thumbnail` | `ReactNode` | Unset | A thumbnail in place of the icon. |
| `href` | `string` | Unset | HTTP, HTTPS or a relative destination. Unsafe or credential-bearing URLs leave a static row. |
| `target` | `AnchorHTMLAttributes<HTMLAnchorElement>["target"]` | Browser default | Browsing context for a link. |
| `rel` | `string` | Unset | Link relationship. A new-tab link also adds noopener and noreferrer. |
| `onOpen` | `() => void` | Unset | Handle the app action or observe an ordinary click on a valid link. |
| `collapsible` | `boolean` | `false` | Start a local preview closed when children exist and neither href nor onOpen is supplied. |
| `children` | `ReactNode` | None | Allowed preview. Visible directly unless it belongs to a closed disclosure. |

Standard React `div` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. `title` names the resource. An inherited `onKeyDown` can handle a key before the built-in Escape behavior.

## Interaction

Native links support normal browser navigation. A local disclosure supports Enter and Space. Escape from its row or open content closes it and returns focus to the row.

## Map data to the panel

**Recorded data.** A replay reference with `body.kind="resource"` identifies its parent `messageId`, `resourceId` and public `label`. Map that label to `title`. The Built-in Agent’s image gallery maps approved bundle entries to captions and links.

**Host and local state.** The host resolves access, destination, thumbnail and preview. A reader’s expansion is local. Use a static row when the resource cannot be opened.

[See the assembled chat.](/components/chat/#assembled-chat)
