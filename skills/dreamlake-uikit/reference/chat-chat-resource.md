# ChatResource

Show a referenced document with a small icon, wrapping title and quiet metadata. A separate action can open another tab without triggering the main row. The host supplies authorized links and preview content.

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `string` | Required | Primary document title; wraps at narrow widths. |
| `description` | `string` | Omitted | Optional supporting text below the title. |
| `icon` | `ReactNode` | File icon | Small source-kind glyph. |
| `kind` | `string` | Omitted | Quiet type and version. |
| `thumbnail` | `ReactNode` | Omitted | Authorized thumbnail in the icon slot. |
| `href` | `string` | Omitted | Checked destination; unsafe URLs stay inert. |
| `target` | `string` | Omitted | Native link target. |
| `rel` | `string` | Omitted | Link relationship; new tabs retain opener protection. |
| `onOpen` | `() => void` | Omitted | Host action on ordinary primary activation. |
| `actions` | `ReactNode` | Omitted | Separate sibling controls; never nested inside the main link. |
| `collapsible` | `boolean` | false | Reveal children when no link or host action is supplied. Escape closes the preview and restores row focus. |

Inherited div attributes, including `children`, `className` and `onKeyDown`, apply to the surrounding group. Without a destination or action, the row is informational.

## Shared slots

Import `chatResourceStyles` from `@dreamlake/uikit/chat` for `root`, `link`, `icon`, `content`, `title`, `meta`, `actions` and `action`. Host-owned document DOM can use these slots without replacing its permission checks or metadata subscriptions. Apply `root` only to standalone rows; inline references retain prose flow. Apply `action` to each secondary control. UIKit does not fetch document content.
