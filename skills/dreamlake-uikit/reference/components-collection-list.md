# CollectionList

Folders, Bindrs and projects use the same row geometry: an 18px type icon,
truncated title, optional location, pin indicator, quiet metadata and a `…` menu.
`CollectionRowBody` also fits inside an existing link or selectable row, preserving
its navigation, selection, drag and preview behavior. DreamLake uses it in its
folder, Bindr and project list rows. The `…` action wrapper is transparent, so
hover and selection tints remain continuous across the row. Metadata yields to
visible actions without changing the row width; there is no page-colored patch
behind the button, including in dark mode.

## Compact connected rows

`CollectionRow compact` uses 32px single-line geometry when `detail` is omitted.
Icons and independent actions remain reachable in narrow panels, while optional
metadata can hide. Compose it with existing `TreeBranchGuides` and `VirtualList`;
see the [Compact tree list](reference/components-compact-tree-list.md) example for separate
selection, disclosure and native source links. `actions` anchors keep their native
navigation while remaining independent of the primary row action.

## Contextual pins

Open a row's `…` menu and choose **Pin to top**. The same entry in the other
examples stays where it was: pins belong to a collection. **Unpin from top**
restores the ordinary sort position. Pinned rows appear once, in a drawer above
the ordinary contents. The drawer starts open and can be collapsed with its
header; a neutral Lucide-derived pin over three translucent, softly shaded sheets identifies
the group. An amber pin leans in from the top left over a slightly smaller, slanted type icon with perspective and a subtle solid shadow on each pinned row. It is status, not another button, and leaves the title clear. This treatment is independent of node or resource type. Search still narrows the pinned entries. These examples keep state in
memory; the product persists collection pins on the server and applies them
before pagination, under the collection's write permissions.

### Pin badges across resource icons

Use the same badge for every type glyph. Toggling status preserves the title's
position; only the type glyph shrinks and tilts in perspective under its top-left amber pin. The badge has no
background box and keeps its accessible “Pinned in this collection” label.
Unpinned icons retain their original markup and slot opacity; only pinned rows
wrap and scale the underlying type glyph.

## Large lists

Use [ListDivider](/components/list-divider/) for labelled boundaries such as
Today and Yesterday. Dividers are never selectable or collapsible; keep them
outside the row selection array and keyboard navigation targets.

Use the existing `VirtualListFlow` for long lists, with the same row renderer.
Keep pagination, loading, errors, selection and data mutations in the host.
Do not merge separately paginated families or sort only the loaded pages to
implement pinning. Use `CollectionList` for a small list already in normal flow.

## Compact panels

Lists respond to their own available width. At **320px or less**, secondary
details, dates, badges and row actions disappear. At **200px or less**, type
icons and pin glyphs also disappear, leaving the titles. Widening the panel
restores those slots without remounting rows or changing selection. Hidden
actions leave the keyboard focus order; title links and selection still work.

`CollectionList` provides the named `uikit-list` container automatically. For
virtualized lists or existing panel wrappers, add `data-collection-panel` to
the width-constrained host. Do not put containment on individual rows or
inline elements. Product-specific rows can mark secondary slots with
`data-collection-part="actions"`, `"meta"`, `"detail"`, or `"icon"`. Keep row
navigation outside those slots. Use the same boundary around header actions
when they should also disappear. Error messages, retry controls and pagination
are not secondary row slots and remain available.

## Row slots

| Prop                 | Purpose                                                              |
| -------------------- | -------------------------------------------------------------------- |
| `icon`, `name`       | Type glyph and title. Long titles show their full text in a tooltip. |
| `nameText`           | Plain tooltip text when the title includes search highlights.        |
| `location`, `detail` | Inline location or secondary row content.                            |
| `meta`, `actions`    | Quiet timestamp or count and independent action targets.             |
| `pinned`             | Accessible “Pinned in this collection” indicator.                    |
| `prefix`, `badge`    | Optional leading control and trailing status.                        |

The host owns accessible names and keyboard selection. Action clicks and key
presses do not activate the row. Preserve native links for navigation and use
`useListSelection` for multi-selection. Keep the same row pattern at narrow
widths and in both themes; do not create a separate list per resource kind.

Inside [SectionedList](/components/sectioned-list/) these rows are tracked by its
travelling fill and paint no hover of their own.

## Pinned drawer

Use `PinnedCollectionDrawer` before the ordinary contents and pass only pinned
rows as its children. It starts expanded (`defaultOpen=true`), supports controlled
`open` / `onOpenChange`, and uses the shared Collapsible for keyboard activation,
height animation and inert hidden content. Render it only when matching pins
exist. Reset expansion for a new collection and omit hidden rows from range
selection. Pass `count` to show the number of matching pinned rows currently shown,
including while collapsed. The count is also announced as the trigger description;
it updates with filtering, pinning and loading more. Omit it only when unknown.
Filtering and loading more stay with the host list.
`PinnedPlaneIcon` is also exported for other contextual pin affordances.

## Collection icons and motion

`FolderCollectionIcon` retains Lucide's closed/open folder silhouettes.
`BindrCollectionIcon` uses three overlapping cards to identify a collection,
with a subtle opaque face and `currentColor` outlines matching adjacent folder strokes.
`CollectionEntry` uses the same muted icon-slot tint and opacity as `CollectionRow`;
its card borders inherit that tint, without a second shade reduction.
The fixed icon slot does not move labels. Hover/focus fans the layers slightly;
`open={true}` holds their full spread and takes precedence over hover.
Existing selected collection rows (`aria-pressed="true"`) and keyboard rows
(`aria-selected="true"`) also hold the Bindr fan open without an explicit `open` prop.
This selected-row fallback applies only to the collection mark, not a status stack
whose disclosure state belongs to its caller.
Reduced motion retains these states without transitions. Custom interactive hosts
can use `data-collection-motion`; standard collection and keyboard rows already
provide the hover/focus context. See the [interactive state example](reference/components-status-stack-icon.md#collection-disclosure-states).
Remove consumer transforms, opacity or face-color overrides when adopting it.

## Compact grid

Choose an exact number of columns without widening the panel. `columns={3}`
keeps three equal columns at any width; use `CollectionLayoutProvider` to share
that choice across nested groups. `CollectionRowBody` uses its optional
`thumbnail` in grid mode and otherwise keeps the type icon. Names retain their
full-text hover label. Arrow keys move focus through the visible grid; item
activation and selection remain owned by the caller. Use `data-collection-item`
on custom focusable rows and `data-collection-span` on section headers/status.

## One-column preview grids

Set `grid` when a responsive preview layout fits only one column. This preserves
thumbnails, tile typography and arrow-key navigation while `columns={1}` alone
keeps the compact list presentation. Entries stay mounted when switching.

```tsx
<CollectionList grid columns={columnsThatFit}>
  <CollectionRow
    name="Scene.usdz"
    icon={<Boxes />}
    thumbnail={<ScenePreview />}
  />
</CollectionList>
```

## Interactive icons

Use `iconInteractive` when the leading icon is a button. Its accessible name stays
exposed and clicks or keyboard actions stay independent of row navigation.
Use `iconInteractive="navigation"` for a native preview navigation button: its
arrow keys continue to the collection keyboard handler. Keep independent menus
in `PreviewSurface.actions`, which isolates their events in either mode.

### Stacked collection previews

For a folder containing several representative covers, pass a
[PreviewStack](/components/preview-stack/) as `thumbnail` and set
`classNames={{ icon: "uikit-collection-icon--preview-stack" }}` on
`CollectionRowBody`. This shared modifier removes the gray thumbnail backing and
clipping so the covers can pull apart on hover or keyboard focus. The surrounding
collection action remains the single navigation target. To add a menu, wrap the
native preview button in `PreviewSurface actions={menu}` inside `thumbnail`.
Use a neutral row wrapper and `iconInteractive="navigation"`; do not nest
buttons or position the menu against the outer tile.

### Moving hover for compact trees

When composing compact tree rows, reuse `useHoverSlider` for one moving hover background.
Mark its host `data-uikit-hover-host` to suppress individual row hover fills.
The [compact tree example](reference/components-compact-tree-list.md) shows full-row tracking,
group-primary expansion and persistent leaf-only selection.

The pinned drawer retains its separate 28px perspective-sheet treatment: the pin
lifts away as the papers fan, and returns when closed. Its existing press and
reduced-motion behavior is unchanged. Folder and Bindr icon `size` defaults to
18 and `strokeWidth` to 1.5.
