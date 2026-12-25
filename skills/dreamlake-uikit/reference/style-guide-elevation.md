# Elevation & depth

Four shadow tints layered onto the panel surface. Light mode uses ink-tinted black at
low opacity; dark mode uses pure black at higher opacity (the same custom property
tracks both themes).

## Shadow scale

`tint-1` is the resting panel base; `tint-2` lifts a popover off the page; `tint-3`
floats a modal or vim-help overlay. The inset variant marks pressed states and focused
inputs.

## Z-index layers

A small fixed set of layers — never invent ad-hoc z-indices.

| Layer | z-index | What sits there |
|---|---|---|
| Page content | `0` (auto) | Body, prose, specimens — the default plane |
| Sticky in-page chrome | `[3]` | Sticky `<H2>` headings inside the prose |
| Search backdrop | `40` | Dim/blur layer behind the cmd+K palette when open |
| Search panel | `[49]` | The cmd+K results card surface |
| Page chrome (topbar) | `50` | The sticky doc topbar |
| Search input (open) | `[71]` | The search input portals out of the topbar when the palette is open, sitting above every other layer so it's the only thing receiving keystrokes |

Component-internal stacking (the `ThemeToggle` puck, the `ZebraRunSpecimen`
selection ring) uses small ints (`z-0` / `z-10` / `z-[1]` / `z-[2]`) inside its own
`isolate` boundary. Those don't compose with the page ladder above — they're private to
the component.

## Collection preview depth

Use [PreviewStack](/components/preview-stack/) to show a collection's contents.
Keep the first cover sharp and straight, at 96% of a single card’s size. Use at
most three covers. Show real rear previews peeking diagonally at rest, including
with only two covers; a shadow alone is not a clear collection cue. On hover or
keyboard focus, the offsets settle and the pages open like a book along the
stationary frame’s left edge. The gray frame wraps one card, not the full deck.
Keep both turning pages above this frame. Pointer movement turns through three
page positions in the opposite direction, without selecting or opening an item.

Only the pages move. The wrapper and thumbnail well keep their size and position.
Keep the well transparent and unclipped. In collection tiles, use
`uikit-collection-icon--preview-stack`. Put menus in `PreviewSurface.actions`,
6px inside the visible stationary card and above every page. Never anchor a
preview menu to the surrounding tile, thumbnail well, or animated page. The
shared surface owns these coordinates and paint order; product CSS must not
override them. Keep menu controls outside the primary button in the DOM. Touch input
and reduced motion keep the covers still. A single cover stays flat. One
surrounding link or button owns navigation and the accessible name.

## Floating agent window

ChatPanel’s window appearance uses the same surface as the floating Built-in Agent. Three neutral shadow layers lift its 14 px corners off the page. The background mixes 80% of the light page color with transparency over an 18 px blur. In dark mode a lighter tint separates the window from the page. A reduced-transparency preference gives it a solid surface. Use the embedded appearance for a panel inside an existing workspace. [See the ChatPanel examples.](/chat/chat-panel/)
