# Rich user bubble sizing

The same Memo agent fixture at 1280×720, cropped to its conversation region. Before: the rich request collapses to a padding-only bubble and one-character text column. After: the rendered block uses available message width.

The host also removes its unconditional `width: fit-content` override so UIKit owns plain-text versus rich-block width. Source text remains available for Copy and folding. The existing browser assertion that rendered user text exceeds 60px is unchanged.

![Before](before.png)

![After](after.png)
