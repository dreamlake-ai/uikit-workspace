# VirtualListFlow

Same external API as [`VirtualList`](./virtual-list), but items render in
**CSS normal flow** instead of being taken out of flow and positioned
individually. Use this variant when virtualization needs to coexist with
`position: sticky` inside items, CSS `gap`, or any other layout rule that
depends on items participating in the document's flow.

## Why a second variant

In the original `VirtualList`, items don't participate in the document's
normal flow, so layout rules that depend on flow behave differently:
`position: sticky` inside an item pins to that item rather than the outer
scroll container, and CSS `gap` / `margin` between items has to be baked
into each item's own padding.

`VirtualListFlow` keeps the same windowing behavior but renders items in
normal flow, so `sticky`, `gap`, and browser scroll anchoring work the
way they do in a non-virtual list. The trade-off is a slightly heavier
repositioning cost on scroll — usually well worth it for lists of cards
or sections with layered structure inside them.

## When to pick which

|                                    | `VirtualList` (absolute)             | `VirtualListFlow` (flow)                    |
| ---------------------------------- | ------------------------------------ | ------------------------------------------- |
| Sticky inside an item              | Pinned to item, not scroll container | Pinned to scroll container ✓                |
| CSS `gap` / `margin` between items | Bake into item padding               | Works natively ✓                            |
| Compositing layers                 | One per visible item                 | None per item ✓                             |
| Repositioning cost on scroll       | Compositor only (cheap)              | Layout (cheap, but heavier than compositor) |
| Async height-change scroll drift   | Possible                             | Browser scroll anchoring keeps stable ✓     |

If a list doesn't need any of the flow-side wins, `VirtualList` is
fine and slightly cheaper. For any list of cards, sections, or items
with sticky/layered structure inside them, prefer `VirtualListFlow`.

## Fixed height

Pass `itemHeight` as a number (px).

## Dynamic height

Pass `itemHeight="dynamic"` for content-driven heights. Each item is
measured after it renders. Use `estimatedItemHeight` to set the initial
layout estimate; the scroll position stays stable when measured heights
replace estimates.

## Infinite scroll

Pass `hasMore`, `loadingMore`, and `onLoadMore`. The callback fires when the remaining content is within `loadMoreThreshold` px
(default `80`) of the bottom, including on first layout, viewport resizing, and
after each page. The example starts with a short page and loads ahead by 240px;
only the visible rows plus `overscan` are mounted.

Each `loadMoreKey` is requested once (default: `items.length`). Pass the actual
next-page cursor when filtering or deduplication can produce an empty page, and
include query/refresh identity when restarting a list. A returned promise prevents
concurrent requests even before `loadingMore` updates. Set `hasMore={false}` on an
error and expose retry in the owning UI; loading completion alone never retries an
unchanged key. Loading is paused while `refreshing` or the viewport has no height.

## Props

`VirtualListFlowProps` extends `VirtualListProps` with `loadMoreKey`. The `style` argument passed to the `children` render fn is just
`{ width: '100%' }` (plus `height` in fixed mode) — no positioning
information, because items are in normal flow and don't need any.

| Prop                  | Type                                | Default           | Description                                                                                                     |
| --------------------- | ----------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `items`               | `T[]`                               | —                 | Array of items to render.                                                                                       |
| `itemHeight`          | `number \| "dynamic"`               | —                 | Fixed height in px, or `"dynamic"` for content-driven heights.                                                  |
| `estimatedItemHeight` | `number`                            | `40`              | Initial height estimate used in dynamic mode.                                                                   |
| `height`              | `number \| string`                  | `"100%"`          | Container height.                                                                                               |
| `overscan`            | `number`                            | `3`               | Extra items rendered outside the visible area.                                                                  |
| `getItemKey`          | `(item, index) => string \| number` | `index`           | Returns a stable key for each item.                                                                             |
| `children`            | `(item, index, style) => ReactNode` | —                 | Render function. Applying `style` is optional in flow mode — only `width` (and `height` in fixed mode) are set. |
| `hasMore`             | `boolean`                           | `false`           | Whether more items can be loaded.                                                                               |
| `loadingMore`         | `boolean`                           | `false`           | Shows a loading indicator at the bottom while true.                                                             |
| `onLoadMore`          | `() => void \| Promise<unknown>`    | —                 | Called once per key within the threshold, including initial layout.                                             |
| `loadMoreKey`         | `string \| number`                  | `items.length`    | Next cursor/query identity; advance after an empty page or explicit retry.                                      |
| `loadMoreThreshold`   | `number`                            | `80`              | Px from bottom that triggers `onLoadMore`.                                                                      |
| `renderLoadingMore`   | `ReactNode`                         | `"Loading more…"` | Custom content shown while `loadingMore` is true.                                                               |
| `onScroll`            | `(scrollTop: number) => void`       | —                 | Fires on scroll with the current `scrollTop` value.                                                             |
| `onRangeChange`       | `(start, end) => void`              | —                 | Fires when the visible index range changes.                                                                     |
| `stickyHeader`        | `ReactNode`                         | —                 | Header rendered inside the scroll container with `position: sticky`.                                            |
| `stickyHeaderHeight`  | `number`                            | `0`               | Height of `stickyHeader`. Subtracted from visible-area calculations so items don't render under it.             |
| `className`           | `string`                            | —                 | Extra classes on the container.                                                                                 |

## Pull to refresh

Pass `onRefresh` and `refreshing` to enable a touch pull or trackpad overscroll
at the top. A focused list also accepts Alt+R. Provide `tabIndex={0}` and an
accessible label describing the shortcut. Existing rows remain visible while
refreshing. A small Lucide droplet follows the physical pull without moving the
rows, then springs away on release. It never appears for initial loading,
background refresh, keyboard refresh, or pagination. Reduced-motion users get an
immediate transition; hidden status text and `aria-busy` retain accessible feedback.

## Share the existing content pane

Pass `scrollElement={pane}` to virtualize rows against an existing ancestor element.
Keep that element in callback-ref state; `null` means the ref is not ready, while
omitting the prop preserves the existing internally scrolling behavior. External
mode ignores `height`, leaves the list in document flow, and uses native parent
scroll events. It never intercepts wheel input or changes the window scroll.
Do not add an overflow or fixed height to the list's own `className`/`style`.
The ancestor must contain the list and own the scrollable viewport.

The rendered range accounts for preceding content, pane resizing and layout
siblings changing height. Padding reserves the unmounted rows; row rendering
stays bounded even when the entire list is before or after the viewport.
`onScroll` receives the ancestor's scrollTop. Load-ahead checks the list end
against that viewport; cursor deduplication is unchanged. Pull-to-refresh is
list-local and disabled in external mode; implement page refresh on its owner.
The component does not manage keyboard selection or synthesize focus targets.

For fixed-height keyboard navigation, call
`scrollVirtualListItemIntoView(listElement, pane, index, itemHeight)` with a valid
item index, wait for the target row to mount via the range callback, then focus it
with `{preventScroll:true}`. The helper scrolls only the supplied pane, retaining
its horizontal position; it does not call the browser's ancestor-scrolling
`element.scrollIntoView()`. Dynamic-height lists require measured offset-aware
navigation owned by the caller. Full-file text selection cannot include
unmounted rows; use an explicit download or paged reader for that purpose.
