# Tree View

A tree lets you follow a path through a scene or a folder. Each item gives
its parent’s ID. When you open a branch, `useTreeState` works out which rows
to show and where to draw the connecting lines.

Pass a flat list of `TreeDataItem` objects to the hook. You choose the icons
and labels. For thousands of items, use `VirtualTreeView` and give it a
`height` so it can render just the rows in view.

## Basic

Pass the `visibleData` from `useTreeState` to `data`, and wire `expandedItems`,
`onToggleItem`, and `hasDescendants` so collapsible folders get a chevron.
`getIcon` returns whatever node icon you want, with the expanded flag for
folder-open states.

The expand chevrons are lucide `ChevronRight` / `ChevronDown` at lucide's default stroke (2), the same weight as every other 11–17px icon in the kit.

## Connectors

A rounded line connects each child to its parent. Follow a branch down
the page. The vertical line continues to the last sibling and stops there.

**Why use an opaque line?** Hover over a row, then select it. The row
changes color. The branch stays the same shade, even where the curve
meets the vertical line. `--tree-guide` supplies that color in both themes.
See [Lines that cross rows](reference/style-guide-color.md#lines-that-cross-rows).

For one-line rows with independent selection and source links, see the
[Compact tree list](reference/components-compact-tree-list.md) composition. It reuses these
guides without introducing another tree data model.

## Nested lists with icon rows

Use `TreeBranchList` around the children of an icon row. Pass the distance
from the parent row’s start edge to its icon slot as `parentIconInset` and
the slot width as `parentIconSize`. Both accept CSS lengths, including CSS
variables. For example, a 12px inset and an 18px slot place the children’s
guide 21px from the start edge. Use the actual parent dimensions at each
level, including any extra padding on child rows. The `step` on
`TreeBranchGuides` can stay the same to keep the elbows a consistent length.

## Drawer entries with visible connections

`TreeBranchGuides` shares the file tree’s rounded elbows with rows owned by another
list or a virtualizer. Pair it with `CollectionEntry` for a drawer disclosure while
retaining the host’s focus, selection, and row actions. It is decorative and adds no
keyboard target. Calculate continuation flags from the full visible hierarchy so
unmounted rows do not break the line.

The `strong` emphasis uses an opaque theme color and a solid 2px stroke. Both
normal and strong guides have opacity 1; selection and hover fills cannot tint the
connection. Switch this page’s light/dark theme to compare the live specimen.

Use `ancestors` for the outer trunks that continue through the row, `branch` for
its own elbow, and `isLast` to stop the current trunk at the final sibling. Root
rows and unresolved relationships have no branch. `step` sets the indentation
column width (20px by default); the host uses the same width for row padding.
The guide never infers parentage, collapses data, or grants access to related rows.

## Selectable

Set `isSelectable` and control selection with `selectedItemIds` /
`onSelectionChange`. With the default `selectionMode="multi"`, Cmd/Ctrl-click
toggles individual rows and Shift-click selects a range; selecting a parent
implicitly covers its descendants.

## Searchable

`TreeSearchBar` is a controlled input with case-sensitive and regex toggles.
Feed its state into `useTreeSearch`, which returns the `filteredData` (matches
plus their ancestor paths) and a `renderLabel` that highlights the matched
substring. Pass `filteredData` back through `useTreeState` and hand
`renderLabel` to the `TreeView`.

A custom `renderLabel` receives the full name, even for a long path.
You can shorten the visible name without changing what search matches.
Without a renderer the tree keeps the last nine characters visible when it can.

To search a second field such as a topic path, pass `matchItem` to
`useTreeSearch`. Use `inputLabel` on `TreeSearchBar` to name the field.
Set `showResultCount={false}` if the tree already shows counts on its
branches. [Waterfall](/components/waterfall/#compare-measurements-with-commands)
uses this field above its signal tree. Type `J4` there to find a joint in
both arms, even with the joint list closed.

## Quiet rows

For a dense list of topics, set `chevronPosition="trailing"`. The label
starts at the same position as a leaf at that depth. The chevron follows
the text, as in [Waterfall](/components/waterfall/). With the chevron in
focus, press Right to open a branch or Left to close it.

You can also control how much of the tree lights up when you point to a row
or select it.

- `hoverSubtree={false}` highlights only the row under the pointer.
- `loneSelectionStyle="ring"` outlines a single selection and leaves the background visible.
- `groupSelection="row"` lets you select a folder without selecting its contents.

## Selected runs — `SelectionRun`

When a list lets you pick several rows at once, wrap each **contiguous** stretch
of selected rows in a `SelectionRun`. The rows keep their own surface and a
single accent ring goes around the run, so five selected rows are one shape
rather than five repeated fills.

Five filled rows say "five things happened". One ringed block says "this is the
selection" — which is the thing a bulk action is about to act on.

Click the rows below: selecting a neighbour grows a run, and deselecting one in
the middle splits it. A gap in the selection is a second run, not a taller one.

The hover block rounds by the same rule, and **breaks where a selected row
interrupts it**. Hovering a group highlights the group and its descendants as
one shape; if one of those descendants is selected it paints its own surface
instead, so the hover band genuinely ends above it and resumes below. Each of
the three pieces rounds all four corners. Treating the selected row as part of
the band left square corners butted against it — the one place a tree row
showed a raw corner.

**Give the run the same corner radius as the rows it wraps.** The ring is
outset, so its inner curve _is_ the run's radius: rows rounded any tighter pull
away from it and leave a sliver at every corner. The default is `var(--radius)`;
override it with `className` if your rows are rounded differently.

The run owns the 2px gap between its rows, because that tight rhythm is part of
reading them as one block. The ring is **outset** and the run sits
above its neighbours, so a row below cannot clip it — but the list around it
still has to leave 2px of side room, or the ring's corners go under whatever
does the clipping. Native `<div>` attributes
are forwarded.

## Props

### `TreeView` / `VirtualTreeView`

| Prop                 | Type                                           | Default       | Description                                                                                      |
| -------------------- | ---------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| `data`               | `TreeDataItemWithMeta<T>[]`                    | —             | Flattened rows with metadata — pass `visibleData` from `useTreeState`.                           |
| `getIcon`            | `(item: T, expanded?: boolean) => ReactNode`   | —             | Icon for each node. Receives the expanded flag for folder-open states.                           |
| `expandedItems`      | `Set<string>`                                  | —             | IDs of expanded collapsible nodes.                                                               |
| `onToggleItem`       | `(id: string) => void`                         | —             | Called when a chevron is clicked.                                                                |
| `onItemHover`        | `(id: string \| null) => void`                 | —             | Called on row mouse enter / leave.                                                               |
| `hoveredId`          | `string \| null`                               | —             | Controlled hovered row id.                                                                       |
| `isSelectable`       | `boolean`                                      | `false`       | Enables row selection.                                                                           |
| `selectedItemIds`    | `Set<string>`                                  | —             | Controlled set of selected node ids.                                                             |
| `onSelectionChange`  | `(ids: Set<string>) => void`                   | —             | Called when the selection changes.                                                               |
| `selectionMode`      | `'single' \| 'multi'`                          | `'multi'`     | `multi` enables Cmd/Ctrl-click toggle and Shift-click range.                                     |
| `hideExpand`         | `boolean`                                      | `false`       | Hide expand chevrons entirely.                                                                   |
| `hasDescendants`     | `(id: string) => boolean`                      | `() => false` | Whether a node has children — pass the helper from `useTreeState`.                               |
| `renderLabel`        | `(label: string, itemId: string) => ReactNode` | identity      | Custom label rendering — pass `renderLabel` from `useTreeSearch` for highlights.                 |
| `renderContextMenu`  | `(item: T) => ReactNode`                       | —             | Right-click menu content for a row.                                                              |
| `hoverSubtree`       | `boolean`                                      | `true`        | Hovering a group also highlights its whole subtree as one block. Set `false` for row-only hover. |
| `loneSelectionStyle` | `'fill' \| 'ring'`                             | `'fill'`      | Lone selected row: solid fill, or the accent ring group selections use (transparent background). |
| `chevronPosition`    | `'leading' \| 'trailing'`                      | `'leading'`   | `trailing` puts a smaller chevron after the label. It points right when closed.        |
| `groupSelection`     | `'subtree' \| 'row'`                           | `'subtree'`   | `'row'` = selecting a group marks only that row; descendants stay unmarked.                      |
| `className`          | `string`                                       | —             | Extra classes on the container.                                                                  |
| `height`             | `number \| string`                             | `'100%'`      | **`VirtualTreeView` only** — container height for virtualization.                                |
| `overscan`           | `number`                                       | `5`           | **`VirtualTreeView` only** — extra rows rendered outside the viewport.                           |

### `TreeDataItem`

| Field           | Type             | Description                                    |
| --------------- | ---------------- | ---------------------------------------------- |
| `id`            | `string`         | Unique node identifier.                        |
| `parentId`      | `string \| null` | Parent id, or `null` for roots.                |
| `label`         | `string`         | Display text (also the search target).         |
| `isCollapsible` | `boolean`        | Marks a node as an expandable folder.          |
| `actions`       | `ReactNode`      | Trailing action content shown on the row.      |
| `disable`       | `boolean`        | Dim and disable interaction for the row.       |
| `selectable`    | `boolean`        | Set `false` to exclude the row from selection. |

### `TreeSearchBar`

| Prop                 | Type                                                       | Description                                                |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| `searchQuery`        | `string`                                                   | Current query text.                                        |
| `setSearchQuery`     | `(query: string) => void`                                  | Updates the query.                                         |
| `isCaseSensitive`    | `boolean`                                                  | Case-sensitive toggle state.                               |
| `setIsCaseSensitive` | `(value: boolean \| ((prev: boolean) => boolean)) => void` | Toggles case sensitivity.                                  |
| `isRegex`            | `boolean`                                                  | Regex toggle state.                                        |
| `setIsRegex`         | `(value: boolean \| ((prev: boolean) => boolean)) => void` | Toggles regex mode.                                        |
| `isRegexValid`       | `boolean`                                                  | Whether the current regex compiles — from `useTreeSearch`. |
| `showResultCount` | `boolean` | Defaults to true. Set it to false if you already show the match count elsewhere. |
| `searchResultsCount` | `number`                                                   | Number of direct matches — from `useTreeSearch`.           |
| `className`          | `string`                                                   | Extra classes on the container.                            |

### `useTreeState({ data, defaultExpanded?, expandedItems?, onToggleItem? })`

| Returns          | Type                        | Description                                                                      |
| ---------------- | --------------------------- | -------------------------------------------------------------------------------- |
| `visibleData`    | `TreeDataItemWithMeta<T>[]` | Flattened, metadata-tagged rows with collapsed subtrees hidden — pass to `data`. |
| `dataWithMeta`   | `TreeDataItemWithMeta<T>[]` | All rows with metadata, ignoring collapse state.                                 |
| `expandedItems`  | `Set<string>`               | Currently expanded node ids.                                                     |
| `toggleItem`     | `(id: string) => void`      | Toggle one node's expanded state.                                                |
| `expandAll`      | `() => void`                | Expand every collapsible node.                                                   |
| `collapseAll`    | `() => void`                | Collapse every node.                                                             |
| `hasDescendants` | `(id: string) => boolean`   | Whether a node has children.                                                     |

### `useTreeSearch({ data, searchQuery, isCaseSensitive?, isRegex? })`

| Returns              | Type                                           | Description                                                             |
| -------------------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| `filteredData`       | `T[]`                                          | Matching nodes plus their ancestor paths — feed into `useTreeState`.    |
| `searchResultsCount` | `number`                                       | Count of direct label matches.                                          |
| `isRegexValid`       | `boolean`                                      | `false` when `isRegex` is on and the query is not a valid pattern.      |
| `renderLabel`        | `(label: string, itemId: string) => ReactNode` | Label renderer that highlights matched substrings — pass to `TreeView`. |
| `hasActiveSearch`    | `boolean`                                      | Whether a non-empty query is active.                                    |
