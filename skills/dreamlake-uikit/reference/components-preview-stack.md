# PreviewStack

Show up to three covers from a folder or collection. Keep the first cover sharp.
On hover or keyboard focus, open the covers like a book. All pages use the left
edge of the middle card as their hinge. The middle card stays flat and has a gray
frame. The frame wraps that card, not the expanded deck. Both turning pages stay
above the flat frame, including in Safari.

Move the pointer across the cover to turn through three page positions. This
motion previews the collection. It does not select an episode or open a folder.
The wrapper keeps the same size and position. Touch input and reduced motion
keep the covers still. Put collection stacks above ordinary entries in the
existing grid.

## One action per collection

Wrap the stack and its title in one native link or button. Opening the collection
belongs to that wrapper; the stack is decorative, inert and pointer-transparent.
Its previews are hidden from assistive technology so duplicate image descriptions
do not repeat the collection name. Use noninteractive image or thumbnail nodes.
Keep menus outside the primary action in the DOM, but place them over the cover
with a higher stacking level. Moving onto a menu must not open the collection. The stack does not fetch files, resolve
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
