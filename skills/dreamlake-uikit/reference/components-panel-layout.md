# PanelLayout

An IDE-style tiling workspace. Panels split, resize, drag onto each other's
edges to re-dock, and merge into tab groups — all over a recursive tree the
host can read, write, and persist.

See [Panel patterns](reference/components-panel-patterns.md) for when to tile, dock, split
into columns or open a dialog.

Overflowing document tabs have no visible scrollbar. Scroll or swipe horizontally: tabs on the right slide over tabs on the left, including the selected tab. Inactive tabs retain their rounded hover fill over an opaque backing, so covered labels cannot bleed through. Keyboard selection reveals the selected tab; reduced motion disables the automatic slide animation.

It is **view-agnostic by construction**. A panel carries a `view` string that
only your `renderBody` / `renderHeader` interpret; the layout never reads it.
Everything a real app needs on top — which views may be tabbed, which one
reclaims space when a panel closes, which panels stay transparent — is injected
through props rather than inferred.

A leaf's close control is lucide `X` (14px, default stroke), the same glyph as Dialog and Modal close buttons.

Three layers ship separately, and the lower two are useful on their own:

| Layer         | What it is                                                          |
| ------------- | ------------------------------------------------------------------- |
| `panel-tree`  | The pure tree — nodes, migration, mutators. No React, no DOM.       |
| `panel-box`   | Panel geometry as CSS math, published as `--panel-x` / `--panel-w`. |
| `PanelLayout` | The renderer plus the pointer and keyboard wiring.                  |

## Declarative requests and agent control

Use the [layout controller](reference/components-layout-controller.md) to address named destinations,
select panels by geometry or content, and apply pin-aware spawn requests. It provides
inspect → resolve → apply above these low-level mechanics, with forkable examples.

## Demo

Drag a divider to resize. Drag a panel by its **tab** or by the **empty area of
its header** (there is no separate grab bar) and drop it on another panel: near an edge it docks to that side, in the centre it
merges as a tab. `⌘D` splits the focused panel to the right, `⌘⇧D` below.
Escape cancels a drag in flight.

When a panel contains another `PanelLayout`, dragging an outer tab over the nested
layout docks against the containing outer panel. Nested panel IDs are not outer
drop targets. A missing or stale target leaves the source panel unchanged, so a
failed drop cannot discard its mounted content.

A tab, tab strip or header press arms a drag only after **6px** of travel (**8px**
for touch); below that it is a click and the panel does not lift. Buttons, links
and form fields inside a header keep their own press. A host element marked
`[data-panel-move-handle]` moves its whole panel or group. Moves are disabled in
compact layouts. The divider width is the `dividerPx` setting (default 10); a
thinner divider keeps a 10px grab area.

The divider is invisible at rest, and no line is drawn along the seam. Under
the cursor a slim frosted pill appears (`.uikit-grip-pill`: `--uikit-grip-fill`
with a `--uikit-grip-ring` hairline and a soft shadow); hover sharpens its edge
and while the divider is held the edge takes the accent. It is the same pill
`ResizeDivider` (and so `ResizableLayout` and `Waterfall`) shows, so every
splitter in an app looks alike. The dock handles on a panel header
are drag handles, not splitters, and keep the grey `--uikit-handle` tokens.
Values and contrast are in the [color tokens](reference/style-guide-color.md#drag-affordances).

> **Note:** `PanelLayout` fills its container. Without an ancestor that has a real height
>   it collapses to nothing — the demos here sit in a fixed-height box.

## Narrow screens

Pass `compact={isNarrow}` at both viewport widths. A shared `TabRow` selects one
full-width panel from every leaf, including inactive group tabs. Arrow keys,
Home, End and Delete work as they do in other UIKit tab rows; `closable` and
`onRequestClose` still govern dismissal. `compactLabel` names the selector for
assistive technology (default: “Workspace panels”). `compactPanelLabel(leaf, active)` can
provide product-specific names without changing desktop titles. `active` is true
only for the selected compact panel, so a Notes tab can show `@workspace/notes`
when selected and `notes` otherwise. Existing one-argument callbacks continue to
work. Labels, tooltips and accessible names update together; the existing tab
shape and mounted content are unchanged.
`compactPanelFitContent(leaf, active)` opts individual text tabs into intrinsic
width without changing their padding. The existing preferred width (170px by
default) remains the maximum, with long labels ellipsized. Return true for an inactive
Notes catalog tab and false when active to retain the normal selected width.
`compactPanelLeading(leaf)` and `compactPanelTrailing(leaf)` place controls before
and after each title, outside its tab button. Use the leading slot for an interactive
connection indicator so selecting a tab and managing its connection remain separate actions.
`compactPanelIcon(leaf)` makes that panel an icon-only tab while retaining its
accessible label. `compactLeading` uses the existing TabRow leading slot for
controls such as a subdued navigation menu; it keeps the row available even
with one panel. Compact rows center their labels against 32px navigation controls while
preserving the standard TabRow appearance.
Hosts choose the breakpoint.

Document tabs share the TabRow spacing: background fills are rounded rectangles
with equal space above and below, while selected and background labels keep the
same vertical position. Label padding owns the compact gap before trailing
badges and close controls; the tab group adds no second gap.
Grouped labels stretch vertically and center their contents without additional
vertical padding, so taller status badges fit inside the same tab height.

For a utility such as a Sessions library that should become a tab when selected,
use `panelAsAction={leaf => leaf.view === 'sessions'}`. At both widths an inactive
utility is a leading action button outside the tab list; selection restores its
normal selected tab and transfers keyboard focus to it. Arrow keys navigate only
the current tabs. Drag a tab onto another panel’s tab strip or singleton title
to join its tabs; dropping over the content edges still splits beside that panel. Panel DOM and drafts remain mounted across this change.

Functional panels such as a resource list can use
`compactPanelAsAction={leaf => leaf.view === 'list'}`. Those panels appear as
standard UIKit action buttons in the same leading-controls group as Menu,
using `compactPanelLabel` for their text and accessible name. Optional
`compactPanelIcon` supplies an icon instead. Both forms have 32px height; the
utility has `aria-pressed`, controls a named region, and has no tab/close affordance.
Only the remaining document panels appear in the tab list. Selection preserves
the same mounted panel and desktop tree.

Compact content uses the shared `.uikit-panel-enter` class: the existing small
horizontal entry runs for 180ms, with reduced motion respected. Apply the class
only to an active retained panel and remove it while inactive to replay entry
without remounting content. Applications can reuse it for navigation and legacy
panel surfaces; it does not change scrolling or animate the tab row.

Compact selection and resizing do not rewrite the desktop tree, group selection,
or saved split sizes. Every view stays connected and mounted across panel changes
and breakpoint transitions, preserving drafts and iframe/editor state. Hidden
surfaces are inert. `focusLeaf(id)` reveals that leaf in compact mode without
changing the desktop layout. Drag handles, dividers and desktop split shortcuts
are suppressed while compact; explicit host split requests remain available and
select the new panel.

Supplying `compact` keeps surfaces mounted on the wide layout while preserving
its existing header and tab chrome. A lone panel needs no selector unless
`compactLeading` supplies controls. Keep passing
`false` on wide screens rather than removing the prop, so the renderer and view
identities remain stable.

## Tab groups

A `group` is a flat tab bar of panels sharing one region. By default, only the
active tab is mounted. Enable `tabbed` to keep each view mounted and connected
while switching tabs or docking it into another region. Groups normally arise from a user dropping one panel onto another's
centre, so `panelGroup` is how you seed a layout that already has tabs. A tab
can be dragged straight out of its group to dock elsewhere. A group that loses
its second-to-last tab becomes a singleton; `showSingleTab` determines whether
that remaining view keeps its tab.

The selected tab joins the body with curved feet on both sides. Background tabs
use flat labels and separators, with a rounded rectangle on hover. The strip
reserves eight pixels inside each scroll edge so the selected tab's feet remain
visible. The close control stays at the visible right edge of its own tab while
the strip scrolls; it always closes that leaf.

A group's tab strip starts 10px from the panel's left edge and 8px from its
top, under a 34px header row. Set `tabStripInset` (`{ left, top }`, in px) to
move it: the header row becomes `top` plus the 26px strip, so the tabs still
stand on the panel below and join it. A tight `{ left: 2, top: 2 }` gives a
28px header:

## Persistent editor and preview views

Use `tabbed` for editors, collaborative documents, and iframe previews that must
retain their own state when hidden or moved. Each leaf keeps one connected body;
inactive bodies are hidden. Closing a leaf disposes its body.

With `showSingleTab` enabled, a singleton uses the same selected tab, linked
tabpanel semantics, and inside close control as a group. Hosts that omit it keep
the plain singleton header. Both presentations keep the existing body mounted.
Multiple views show tabs beside the active view's header controls. The strip
reserves the toolbar's measured position plus a 4px gap, so removing a host header
gutter gives that space back to the tabs. It does not cover background tabs with
an oversized action container. Custom labels
stay on one line and clip when they reach those controls.

Use `renderTabStripLeading(leaf)` to put actions for the active leaf before the
scrollable tab list. For example, a chat can place its History and New conversation
buttons here on desktop and compact layouts.

Use `renderTabTrailing(leaf)` for a copyable reference or other independent tab
action. It follows the label and precedes the shared close inside the sticky
end area. Keep active-only reference visibility in the host; UIKit does not hide
unrelated trailing actions on background tabs. `renderHeader` remains the active
view's toolbar slot, so a tab change selects its contextual controls without
moving the body or copying its controller.

Both panel groups and compact `TabRow` selectors share the configurable
[document-tab surfaces](reference/style-guide-color.md#document-tabs-and-workspace).

```tsx
<PanelLayout
  ref={layout}
  tabbed
  initial={() =>
    panelGroup([
      panelLeaf({ view: "editor", title: "Draft" }),
      panelLeaf({ view: "preview", title: "Preview" }),
    ])
  }
  renderTab={(leaf) => <span>{leaf.title}</span>}
  renderHeader={(leaf) => <ViewActions viewId={leaf.id} />}
  renderBody={(leaf) => <ViewBody viewId={leaf.id} kind={leaf.view} />}
  onFocusedLeafChange={(leaf) => setActiveView(leaf.id)}
  onRequestClose={(id) => {
    if (canClose(id)) layout.current?.closeLeaf(id);
  }}
/>
```

`onRequestClose` delegates user close actions to the host. When supplied, the
host must call `closeLeaf` after its save/discard guard permits disposal.
`showSingleTab` can opt individual singleton leaves into tab presentation.
Calling `focusLeaf(id)` also activates that leaf when it belongs to a group.
Keep resource identity keyed by leaf ID; hiding or moving a view must not replace
its document or authorization context.

## Singletons

Some views should never be tabbed — a settings pane, a connection status, a
sessions list you want exactly one of. `isTabbable` marks them: the centre drop
zone is suppressed whenever either side of a merge is a singleton, so the live
drag preview and the actual drop always resolve to the same edge.

Drag **Settings** onto the editor's centre below — it docks to an edge instead
of merging. Drag Editor and Terminal onto each other and they tab.

## Panels that stay

A panel can be the SUBJECT of a screen rather than an auxiliary view — the note
you are reading, with reference panels beside it. Closing that one would leave
a window of satellites with nothing to orbit.

`closable` refuses it. The header's close button goes, a tab's × goes, and
Delete on that tab does nothing. It is a policy rather than a class hook
precisely because hiding the button is not enough: Delete never touches one, so
the refusal lives next to the close handler and the affordances just reflect it.

```tsx
<PanelLayout
  initial={initial}
  closable={(leaf) => leaf.view !== "subject"}
  primaryView="subject"
/>
```

The imperative `closeLeaf` is deliberately NOT gated — a host taking a panel
away itself already knows its own policy, and would otherwise have to flip the
predicate first just to clean up after a route change.

## Filling the panels

`renderBody` and `renderHeader` are the only place a `view` string means
anything. A custom header replaces the default dot-and-title, but the drag
handle and close button stay — they are chrome the layout always owns.

`primaryView` names the panel that reclaims space: close `Terminal` below and
`Editor` absorbs the whole freed slot instead of every sibling growing a little.

## Driving it from code

The ref handle mutates the same tree the user does, and `onChange` reports every
mutation from either source.

## Persisting a layout

Save on `onChange`, restore in `initial`. `usePersistedPanelLayout` is both
halves, with the parts that are easy to get wrong already handled.

```tsx
const persisted = usePersistedPanelLayout({
  key: 'my-app:layout',
  fallback: () => panelSplit('row', [panelLeaf({ view: 'chat' }), panelLeaf({ view: 'files' })]),
  validate: (root) => hasView(root, 'chat'), // reject a saved tree missing the primary panel
})

<PanelLayout initial={persisted.initial} onChange={persisted.onChange} />
```

> **Warning:** Saved layouts are wrapped in a `{ v, root }` envelope, which has no top-level
>   `kind`. Shape-check the raw blob first and you reject every layout saved under
>   the current format — silently wiping the user's layout on upgrade.
>   `unwrapLayout` handles both the envelope and a bare tree from before it
>   existed; `normalizeTree` migrates whatever comes out.

| Option       | Type                          | Default        | Description                                          |
| ------------ | ----------------------------- | -------------- | ---------------------------------------------------- |
| `key`        | `string`                      | —              | Storage key. Namespace it per user or workspace.     |
| `fallback`   | `() => PanelNode`             | —              | Tree to use when nothing usable is saved.            |
| `storage`    | `Storage`                     | `localStorage` | Any `Storage` — e.g. `sessionStorage`.               |
| `validate`   | `(root) => boolean`           | —              | Last word on a restored tree, run _after_ migration. |
| `transform`  | `(root) => PanelNode \| null` | —              | Narrow what gets saved — pair with `scopeSubtree`.   |
| `debounceMs` | `number`                      | `150`          | Write coalescing window. `0` writes immediately.     |

Returns `{ initial, onChange, clear, reset }`. A pending write is flushed on
unmount and on `pagehide`, so the last drag of a session isn't lost.

> **Warning:** `initial` RESTORES a layout, so wiring the toolbar's Reset to it hands back
>   the very layout the user is clearing. `reset()` is the other half — it forgets
>   the saved layout and returns the fallback. Pass it as `resetTo`, or call it
>   yourself and give the result to `replaceRoot`.

## Scoped layouts

"The layout is per-document and swaps when you switch documents" falls apart the
moment app-wide chrome shares the same tree: a connection panel or a settings
pane either duplicates into every document's saved layout, or vanishes when you
open a document whose layout predates it.

Give each panel an owner. `scopeSubtree` then extracts just the part one owner is
responsible for, and `tagOwnerScopes` stamps the scope into the tree before you
save it — so a later reader honours what was saved rather than re-deriving it
from a rule that has since changed.

```tsx
const scopeOf = (leaf) => (GLOBAL_VIEWS.has(leaf.view) ? "global" : "document");

usePersistedPanelLayout({
  key: `doc:${docId}:layout`,
  fallback: freshDocLayout,
  transform: (root) => scopeSubtree(root, "document", scopeOf),
});
```

`pruneLeaves(node, keep)` is the primitive underneath, and is useful on its own
whenever you need to drop panels and be left with a tree that still renders: a
split keeps the sizes of its survivors (renormalized), a split down to one child
is replaced by that child, and a group collapses by the group's rules — a stale
active tab is re-clamped rather than left dangling.

## Opening a view

`resolveViewSplit` answers "where should this view open?" with no DOM and no side
effects, so the decision is testable on its own. It returns `{ skip: true }` when
the view is already open, which is what makes an open IDEMPOTENT — a deferred
open that re-runs after the panel exists is a no-op rather than a second copy.

```tsx
const plan = resolveViewSplit({
  root: panelRef.current?.getRoot() ?? null,
  view: "diff",
  anchorView: "editor", // open alongside the primary panel
  fallbackLeafId: firstLeafId,
  prefs, // remembered { dir, before, px } per view
  widthOf: (id) => measure(id),
});
if (!("skip" in plan)) {
  panelRef.current?.splitWith(
    plan.targetId,
    plan.dir,
    "diff",
    "Diff",
    plan.before,
    plan.fraction,
  );
}
```

A remembered pixel width is converted to a fraction of the target's _current_
width, so a restored width behaves at any window size; an unmeasurable target
drops the fraction instead of dividing by zero.

## Keyboard and accessibility

| Where          | Keys                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------- |
| Any panel      | `⌘/Ctrl D` split right · `⌘/Ctrl ⇧D` split down (see `splitShortcut`)                             |
| Tab bar        | `←` `→` move between tabs (selection follows focus) · `Home` `End` first/last · `Delete` close    |
| Divider        | `←` `→` (or `↑` `↓`) nudge · `PageUp` `PageDown` coarse · `Home` `End` to the minimum either side |
| Drag in flight | `Escape` cancels                                                                                  |

The tab bar is a real `tablist`: tabs are `<button>`s carrying `aria-selected`
and `aria-controls`, the panel they control is the matching `tabpanel`, and the
strip is a single tab stop with focus roving inside it. Each divider is a
focusable `separator` reporting `aria-valuenow/min/max`, and the keyboard runs
through the same clamp as the pointer, so no key can push a panel below its
minimum.

> **Note:** Dragging a panel onto another's edge — or a tab out of its group — has no
>   keyboard equivalent. The split shortcut and the imperative handle cover
>   creating and closing panels; rearranging them needs a pointer.

## Panel geometry without measuring

Content inside a panel sometimes needs to know where that panel _is_ — a column
centered on the viewport rather than on its panel, a header that must line up
with the body beneath it. Measuring with a `ResizeObserver` is the obvious way
and the wrong one: the callback fires after layout and commits a frame late, so
during any animation that moves the panel the content chases an edge that has
already moved, and visibly shakes.

It never needs measuring. A panel's box is pure arithmetic over the panel area
and the split ratios above it, so each level hands its children a `calc()`-able
**expression**, which every leaf publishes as `--panel-x` and `--panel-w`. The
browser resolves it in the same layout pass as everything it depends on, every
frame, for free.

The contract is that the host declares `--panel-area-x` / `--panel-area-w` on
(or above) the element it mounts the layout into, as real lengths — typically a
`calc()` of the surrounding chrome, e.g. `100vw - var(--sidebar-w)`. Pass
`rootBox` to use different variable names. The demos on this page don't declare
them — nothing here reads `--panel-x`, so it stays inert.

## Server rendering

Node ids come from module-level counters, so a tree built during SSR and again
on the client will not agree. Mount the layout client-only, or hand it a tree
whose ids are fixed. For the same reason, build trees inside the `initial`
callback rather than at module scope.

Each layout scopes its DOM lookups to its own root, so several on one page stay
independent — a drag in one can never dock into another.

## Props

`animateSplitEntry` opts into a 220 ms glide when a new right-hand panel splits
the existing whole panel. The list really narrows while the detail widens; connected
view surfaces remain mounted. The imperative example above enables it. Initial
and restored layouts, tab changes, divider resizing, compact screens, and reduced
motion stay immediate. Persistence and commands always see the final sizes.

| Prop                       | Type                                      | Default             | Description                                                                                                                         |
| -------------------------- | ----------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `initial`                  | `() => PanelNode`                         | 3-panel demo        | Builds the initial tree. Called once, on mount.                                                                                     |
| `dividerPx`                | `number`                                  | `10`                | Divider width in px. Below 10 the grab area stays 10px.                                                                             |
| `tabStripInset`            | `TabStripInset` (`{ left, top }`)         | `10` / `8`          | Tab strip offset in px from a tabbed group's left / top. Header row = `top` + the 26px strip.                                       |
| `initialSingle`            | `boolean`                                 | `false`             | Without `initial`: `true` starts with one panel.                                                                                    |
| `root`                     | `PanelNode`                               | —                   | Controlled mode. The layout renders this and never mutates its own state; every change arrives via `onChange`.                      |
| `onChange`                 | `(root: PanelNode) => void`               | —                   | Fires on every tree mutation — split, close, resize, dock, reset. The hook for persistence.                                         |
| `onResize`                 | `(root: PanelNode) => void`               | —                   | Fires _only_ on a divider drag — the one signal that expresses "I want this panel at this size".                                    |
| `renderBody`               | `(leaf: LeafNode) => ReactNode`           | placeholder         | Renders a panel's content. Dispatch on `leaf.view`.                                                                                 |
| `renderHeader`             | `(leaf: LeafNode) => ReactNode`           | dot + title         | Replaces the header's centre content.                                                                                               |
| `isTabbable`               | `(view?: string) => boolean`              | every view          | Return `false` to make a view a singleton that can never be tab-merged.                                                             |
| `closable`                 | `(leaf: LeafNode) => boolean`             | every panel         | Return `false` to withhold a panel's close affordances _and_ refuse those closes. The handle's `closeLeaf` is not gated by it.      |
| `primaryView`              | `string`                                  | —                   | The view that absorbs a freed slot when a sibling closes. Default: every sibling grows proportionally.                              |
| `leafClassName`            | `(leaf: LeafNode) => string \| undefined` | —                   | Extra classes on a panel root. Appended, so `bg-transparent` overrides the default opaque fill.                                     |
| `headerClassName`          | `(leaf: LeafNode) => string \| undefined` | —                   | Extra classes on a panel header band. Appended.                                                                                     |
| `headerContentClassName`   | `(leaf: LeafNode) => string \| undefined` | `overflow-hidden`   | **Replaces** the overflow policy on the custom-header wrapper.                                                                      |
| `rootBox`                  | `PanelBox`                                | `--panel-area-x/-w` | The box the tree's root occupies, as CSS math.                                                                                      |
| `contentColumnHeaderClass` | `string`                                  | —                   | Class for the header of a panel that has both a custom header and a `contentMax` — the hook for a viewport-centered content column. |
| `palette`                  | `readonly string[]`                       | 8 tints             | Tints for placeholder panels and the drag surrogate.                                                                                |
| `splitShortcut`            | `false \| { key?: string }`               | `{ key: 'd' }`      | `⌘/Ctrl + key` splits the focused panel (`⇧` = vertical). `false` removes the binding.                                              |
| `showToolbar`              | `boolean`                                 | `false`             | Show the built-in toolbar (title, hints, Reset).                                                                                    |
| `toolbar`                  | `ReactNode`                               | —                   | Replace the toolbar's contents. Implies `showToolbar`.                                                                              |
| `resetTo`                  | `() => PanelNode`                         | `initial`           | What the toolbar's Reset builds. Point it at a _fresh_ tree whenever `initial` restores one.                                        |
| `className`                | `string`                                  | —                   | Extra classes on the root element.                                                                                                  |

## Handle

`ref` exposes the imperative API.

| Method                                                               | Description                                                                              |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `splitWith(leafId, dir, view?, title?, before?, size?, contentMax?)` | Split a panel, seeding the new one. `size` is auto-computed for row splits when omitted. |
| `getRoot()`                                                          | The current tree.                                                                        |
| `replaceRoot(tree)`                                                  | Swap the whole layout. Migrates the incoming tree and reseeds the id counters past it.   |
| `inspect()`                                                          | Every panel with its live pixel rect, walked from the DOM.                               |
| `closeLeaf(id)`                                                      | Close a panel. Closing the last one leaves a fresh blank panel.                          |
| `focusLeaf(id)`                                                      | Target keyboard splits at a panel. No-op for a dead id.                                  |

## Tree model

`panel-tree` is importable on its own — pure, DOM-free, and unit-testable. Every
mutator returns a new tree and never mutates the one it was handed.

Don't memoize on node identity, though. A mutator rebuilds every node along the
path it walks, so a subtree it changed nothing in still comes back as a new
object — and a split that lost no children is rebuilt all the same. Compare by
`id`, which survives a mutation, rather than by reference.

| Export                                                                                         | Description                                                                       |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `panelLeaf` · `panelSplit` · `panelGroup`                                                      | Builders for composing a tree.                                                    |
| `applySplit` · `applyClose` · `applyResize` · `applyDock` · `applyAddTab` · `applyActivateTab` | The mutators the UI drives.                                                       |
| `extractLeaf` · `insertBeside`                                                                 | Pull a panel out and put it back — what a dock is made of.                        |
| `findLeaf` · `findLeafByView` · `firstLeafId`                                                  | Queries.                                                                          |
| `normalizeTree` · `normalizeGroup` · `wrapLayout` · `unwrapLayout`                             | Migration and the persistence envelope.                                           |
| `dockSideFromPoint` · `dockRect`                                                               | Drag geometry: which edge a cursor is nearest, and the rect a drop would produce. |
| `reseedCounters`                                                                               | Lift the id counters past a restored tree so new nodes cannot collide.            |

## Responsive collapse threshold

Set `compactBreakpoint={768}` to keep adjacent panels visible on tablets and show one panel below 768 CSS pixels. The default is no automatic collapse; `compact` overrides the breakpoint when supplied. Hidden panels stay mounted across the transition.

Use `compactHeaderInTabRow={(leaf) => leaf.view === "note"}` to place that panel’s `renderHeader` controls beside the compact tabs. Only the active panel’s controls appear, and its separate header row is removed; the editor stays mounted.

Document tab strips accept mouse-wheel scrolling as well as trackpad and touch gestures. Inactive tabs slide as rounded rectangles with centered labels; the active tab keeps its right edge and controls above the stack.

### Compact title details

`compactPanelTitle(leaf, active)` optionally renders a rich, noninteractive title
inside the compact tab. Keep `compactPanelLabel` as its stable accessible name.
Use `compactPanelTrailing` for copy or other buttons outside the tab button;
never nest an interactive control inside the title. A custom title suppresses
the automatic native title tooltip so it can provide a shared contextual hint.

`showTabClose(leaf)` controls only the tab’s visible close affordance. A host can
hide it for a lone view and render a close button in its header, then restore
tab closes for grouped views. `closable` still owns dismissal policy, and Delete
on a focused tab continues through `onRequestClose` even when its icon is hidden.

The [layout controller](reference/components-layout-controller.md#revision-checked-split-resizing)
also supports revision-checked split weights and commit subscriptions for a host
that connects its open workspace to an agent. The host owns authentication and
connection lifetime; PanelLayout preserves leaf identity during these resizes.
