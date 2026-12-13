# ChatCommandList

Use ChatCommandList when suggestions should follow what the reader types. The Built-in Agent keeps focus in the editor while the arrow keys move between commands. The current command shows the Enter hint at its outer edge.

## Use it in a panel

Pass **label** (the name of the list), **rows** (an array of `ChatCommandOption`), **selected** (the zero-based row index) and **onPick(index, newTab)**. Each row needs a stable `key` and a `label`. Supply an `icon`, `detail`, `mono` or `metaMono` to distinguish kinds of results. Optional `hint` and `altHint` describe available shortcuts. A `muted` row can explain why an item is unavailable. The app owns that decision.

Set **match** to highlight the first matching text, **empty** for an empty list, or **dim** when the selected result is stale. The list uses “open” as the default Enter hint. A row can override it. Set **id** to connect the input with the list and its option IDs (`id-index`).

The host filters rows, moves the selection with arrow keys and handles Enter, Escape and composition. A click chooses the row. Control-click, Command-click or middle-click requests a new tab through the same callback. The component performs no navigation. Put it in the context slot above the composer.

[See the assembled chat](/components/chat/#assembled-chat).
