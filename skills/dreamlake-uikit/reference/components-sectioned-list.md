# SectionedList

Group compact rows with `ListSection`, then place `ListShowMore` at the bottom. One travelling cursor fill follows rows and the expansion control, including keyboard focus. Links and buttons retain their own semantics and actions. Touch scrolling does not activate the hover fill.

The host owns data, filtering, expansion and navigation. Keep the composer outside the changing list contents; expanding sections must not replace it. Pass `aria-expanded` and a local callback to the footer. Use the same button for Show more and Show less to retain keyboard focus.

## One inbox from the existing row

Put `CollectionRow`s straight into a section. With no `rowSelector`, the cursor fill follows them and they paint no hover of their own, so every section behaves the same. Do not add a second row component or a section per message kind: show mentions, unread and private items in one list, ordered by urgency, and tell them apart with `icon` and `badge`.

## Props

| Component / prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `SectionedList.children` | `ReactNode` | — | Sections, statuses and the expansion row. |
| `SectionedList.rowSelector` | `string` | `CollectionRow`s | Set only for your own row wrappers; rows and footers marked `data-sectioned-list-row` remain targets. |
| `ListSection.title` | `ReactNode` | Required | Accessible heading for this group. |
| `ListSection.end` | `ReactNode` | — | Trailing header slot: a count or one section action. |
| `ListSection.footer` | `ReactNode` | — | Below the rows: status, retry or load more. |
| `ListShowMore.children` | `ReactNode` | Show more | Action label, such as Show less after expansion. |
| `ListShowMore.onClick` | Native button callback | — | Host-owned expansion; no navigation or data request is built in. |

All three components forward native DOM props and refs. Mark row links or their wrappers with `data-sectioned-list-row`. Selected, disabled and danger rows retain their own fill; the cursor overlay steps aside. Host keyboard navigation may span section boundaries without replacing normal Tab, link and button behavior. Cursor movement, loading and expansion do not change panel width.
