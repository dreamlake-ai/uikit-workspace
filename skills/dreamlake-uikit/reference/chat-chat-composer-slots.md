# ChatComposer slots

`ChatComposer` keeps the draft and its focus in one mounted editor. These named
slots let a host arrange compact controls around that editor without replacing
the composer. The eyebrow is one shared row: the leading slot can show the
selected model and effort while idle, then replace them with short activity
text while a turn runs. The trailing slot can show token usage.

The eyebrow is a thin, muted text row above and outside the filled composer
cell. It has no overlay, pill, border or background. The input-trailing slot
sits inside the composer cell’s top-right corner, even when tools or attachments
precede the text. The textarea
reserves 32px at its inline end on every line, so text cannot run underneath a
fixed expand control. The footer slots place attachments and other controls at
the left, with history immediately before the built-in send/stop control.

## Slots

| Prop              | Render location                     | Common use                                                           |
| ----------------- | ----------------------------------- | -------------------------------------------------------------------- |
| `eyebrowLeading`  | Shared row, left                    | Model and effort while idle, or short activity status while running. |
| `eyebrowTrailing` | Shared row, right                   | Token usage or another concise trailing hint.                        |
| `aboveEditor`     | Between the eyebrow and editor      | Playback controls or a short notice outside the filled editor.        |
| `inputTrailing`   | Editor, top-right                   | Expand/collapse control. Its width is reserved from textarea text.   |
| `footerLeading`   | Bottom row, left                    | Attachment picker and compact actions.                               |
| `footerTrailing`  | Bottom row, before Send             | History and other trailing controls.                                 |
| `statusLabel`     | Bottom row, beside leading controls | Override the default status label; pass `null` to hide it.           |

Each supplied slot has a matching `data-chat-composer-slot` marker for host
layout assertions. With no new slot props, the existing toolbar, attachments,
actions and status layout stays unchanged.

The eyebrow sits directly above the editor by default. Use `aboveEditor` to insert a row between them. Taller `beforeInput` content, such as empty-chat suggestions, stays above the eyebrow. Switching idle controls to activity text preserves the same editor and draft.
