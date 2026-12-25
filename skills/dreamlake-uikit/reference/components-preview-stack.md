# PreviewStack

Show up to three covers from a folder or collection. Keep the first cover sharp.
The front cover is 96% of a single card’s width and height. At rest, real rear
previews peek diagonally down and right: 3px / 1° for the second, 6px / 2° for the
third. Two-cover stacks use a slightly clearer 4px / 1.5° peek for their back card.
This cue remains visible on touch and with reduced motion.

On hover or keyboard focus, the offsets settle and the covers open like a book
along the frame’s left edge. The gray frame and action menu stay fixed; only the
preview pages move. The frame wraps one card, not the expanded deck. Both turning
pages stay above the flat frame, including in Safari.

Move the pointer across the cover to turn through three page positions, in the
opposite direction to the pointer. This
motion previews the collection. It does not select an episode or open a folder.
The wrapper keeps the same size and position. Touch input and reduced motion
keep the covers still. Put collection stacks above ordinary entries in the
existing grid.

## One action per collection

Wrap the stack and its title in one native link or button. Opening the collection
belongs to that wrapper; the stack is decorative, inert and pointer-transparent.
Its previews are hidden from assistive technology so duplicate image descriptions
do not repeat the collection name. Use noninteractive image or thumbnail nodes.
Use `PreviewSurface actions={menu}` around the preview action to keep the menu
inside the visible card, above all turning pages. The menu is a sibling of the
native preview button, never nested inside it. Do not position menus against the
tile or the larger thumbnail well: a stack’s stationary card is inset from both.
Moving onto or opening a menu must not open the collection. The stack does not fetch files, resolve
permissions, create an episode list or start playback.

```tsx
<a href={collectionUrl}>
  <PreviewStack
    previews={covers.map((cover) => (
      <img key={cover.id} src={cover.url} alt="" />
    ))}
  />
  <span>{collection.name}</span>
</a>
```

## Menus on previews

`PreviewSurface` owns both the anchor and the stacking order. Its action slot
sits 6px inside the stationary card, including all three book poses. A single
cover or ordinary image uses its full preview bounds. The menu remains fixed
when the deck turns. Leave `PreviewStack` decorative; place controls in the
sibling action slot so they remain available to keyboard and touch users.

```tsx
<PreviewSurface actions={<CollectionMenu collection={collection} />}>
  <button type="button" aria-label={collection.name} onClick={openCollection}>
    <PreviewStack previews={covers} />
  </button>
</PreviewSurface>
```

In `CollectionRowBody`, put this surface in `thumbnail` and set `iconInteractive="navigation"` for its native navigation button.
Use a neutral outer row, not a button containing other buttons. Make the preview
action fill the surface. Actions stop propagation without preventing their native
behavior. Do not add page-specific absolute coordinates or z-index overrides.

| PreviewSurface prop | Type        | Purpose                                               |
| ------------------- | ----------- | ----------------------------------------------------- |
| `children`          | `ReactNode` | Preview, optionally inside its native button or link. |
| `actions`           | `ReactNode` | Independent overlay controls inside the visible card. |
| `className`         | `string`    | Additional classes on the surface.                    |

## Content and sizing

The first preview stays sharp and in front. At most three nonempty preview nodes
render. A single preview uses the full cover area without fabricated rear layers;
no previews render nothing. The host chooses a folder icon, loading state or retry
action when covers are unavailable. Resolve cover URLs through the same authorized
asset path as ordinary previews, and do not download a whole scene for a cover.

The stack fills its parent width with a 16:10 footprint. Its middle card owns the
frame. The wrapper has no background panel. Leave overflow visible
around its host so the expanded covers can extend beyond that footprint. In a
`CollectionRowBody`, set
`classNames={{ icon: "uikit-collection-icon--preview-stack" }}` to remove the
thumbnail well's background and clipping; ordinary file thumbnails keep their well.
Keep the active collection above neighboring cards when its host establishes a
stacking context. Use the existing collection grid's sizing controls and scrolling;
do not put a second scroll area or a mini-grid inside the stack.

| Prop        | Type          | Purpose                                             |
| ----------- | ------------- | --------------------------------------------------- |
| `previews`  | `ReactNode[]` | Ordered cover nodes; first is front, maximum three. |
| `className` | `string`      | Additional classes on the presentation wrapper.     |
