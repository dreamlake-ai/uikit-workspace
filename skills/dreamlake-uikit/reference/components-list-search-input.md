# ListSearchInput

A controlled search field for list panels, extracted from the app's Profile,
Vault, and Compute toolbars. Search always remains an input. A selected category
can become a badge to make more room for the field while searching. A `/`
separates the last chip from the input and disappears when you remove the
last chip.

## Category badge and expanded search

Focus search to fold the category choices into a badge. The input takes the
remaining width and its 1px baseline turns from hairline to ink. The badge has no dropdown: its × removes the filter, returning to all categories. Blurring an empty search restores the choices; a nonempty query
keeps its category visible. Category state belongs to the host, not the input.

## Multiple filters

Ordered chips combine independent filters. Backspace removes the last chip, nearest
the input, without changing the query. Each × removes only its own filter.

## Tag filters

Pass `{ tag: true, label: "size-m", onRemove }` for a removable `#size-m` badge.
Use `SearchFilterBadge` for the same neutral button outside the input.
Tag filters wrap while the slash stays with the input. Long names truncate and
retain their full accessible removal label. The field scrolls after three rows.

## Standard underline

The default has a light baseline and fits toolbars that keep every filter visible.
Import `@dreamlake/uikit/styles.css` once with the app's shared tokens.

## Props

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `query` | `string` | required | Controlled search text. |
| `onQuery` | `(value: string) => void` | required | Receives edits; does not fetch or filter data. |
| `placeholder` | `string` | `search` | Placeholder and accessible input name. |
| `strongUnderline` | `boolean` | `false` | Keeps the ink baseline while a query is present, not only on focus. |
| `filter` | `{ label: string; tag?: boolean; onRemove: () => void }` | — | Removable filter badge; omit for the unfiltered state. |
| `filters` | `{ label: string; tag?: boolean; onRemove: () => void }[]` | — | Ordered removable chips; takes precedence over `filter`. |
| `hasLeadingContent` | `boolean` | `false` | Show the `/` separator when the host renders content directly before the field. Built-in chips show it automatically. |
| `searchRef` | `RefObject<HTMLInputElement or null>` | — | Focus the underlying input from the host. |
| `onKeyDown` | `KeyboardEventHandler` | — | Additional keyboard handling; preventDefault overrides built-in keyboard handling. |
| `className` | `string` | — | Root layout classes. |

## Keyboard and accessibility

The field is always keyboard focusable. Escape blurs without clearing the query.
Backspace with a collapsed caret at position zero removes the filter, even when
text follows the caret. Selected text, composition, and modified Backspace keep
their native editing behavior. The × button also removes the filter and returns
focus to the input. Neither action changes the query.
Use `searchRef.current?.focus()` for a host-owned shortcut; the component never
registers a global handler. Native `type="search"` and password-manager hints
prevent address and payment autofill prompts. Supply a descriptive placeholder
such as `search notes`, which is also its accessible name.

Use `FilterBar` for a complete toolbar and `InputRoot` for a filled form field.
