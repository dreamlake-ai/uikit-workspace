# LogViewer

A passive row renderer for recorded text. Use the same component below both provider
logs and application logs so their 11px monospace text and 18px line rhythm agree.
Headers, source labels, fetching, timestamps, failure context, live-tail policy and
Expand/Back controls belong to the caller. No editor, terminal parser, live region,
automatic scrolling or network request is created.

## Preview and full reader

`mode="preview"` shows at most `previewLines` rows (default 12), with no inner
scrollbar. Choose the slice before passing it: first failure with context, current
tail, or another recorded range. Label that range and any unavailable earlier lines
outside the component; it does not infer global line counts or completeness.

Long lines truncate visually. Leading bracket flags longer than 28 Unicode code
points shorten in the preview; original text remains in the title and accessible
label. Flags later in the message are unchanged. Literal ✓ and ✔ use the standard
blue check color without changing the text.

`mode="full"` renders all supplied rows and wraps long text. It keeps the exact
supplied text, including bracket flags. Its parent owns scrolling: put the full
reader in the existing content pane rather than another height-limited overflow
container. Text remains selectable in both modes, including inside an otherwise
nonselectable action surface. This component never enables scroll containment.

## Recorded fields and accessibility

Rows accept `id`, `text`, optional `lineNumber`, `timestamp`, and `tone`.
Use stable IDs when appending or replacing rows. `lineNumbers` displays supplied
numbers only; missing numbers stay blank instead of inventing a source offset.
Timestamp strings are caller-formatted recorded values, never generated clocks.
Tones are `default`, `muted`, `info`, `success`, `warning`, or `error`; keep status
words in the text so color is not the only signal. All text is React-escaped.

Use `aria-label` to name the viewer and retain the section heading. No live-region
announcements are enabled by default: an active log could otherwise overwhelm
screen readers. Keep expand/back keyboard focus and view position in the caller.

## Large archives and scroll ownership

Preview rendering is bounded regardless of input size. Full mode intentionally
renders the supplied range in document flow and is suitable for the current
300-line evaluation log response. It is **not** an unbounded archive renderer.
Page larger archives into explicitly labelled ranges; retain a raw download for
whole-file search/copy. Do not claim browser selection includes unmounted rows.
`VirtualList` owns its scroll container. `VirtualListFlow` can share an explicit
ancestor via `scrollElement`; it still unmounts offscreen rows. Wrapped full logs
have variable heights, so measure their workload before choosing virtualization.
A controlled 20,000-line study fixture took about 1.9 seconds to open with roughly
60,000 DOM nodes; the study uses explicit 300-line pages rather than mounting the
whole archive or adding another scroll container.

## Props

| Prop                         | Default   | Purpose                                        |
| ---------------------------- | --------- | ---------------------------------------------- |
| `rows`                       | required  | Readonly recorded row array                    |
| `mode`                       | `preview` | Bounded preview or parent-scrolled full reader |
| `previewLines`               | `12`      | Nonnegative row limit; affects preview only    |
| `lineNumbers`                | `false`   | Show supplied row numbers                      |
| `className`, HTML attributes | —         | Surface styling and accessible name            |

Use `CodeBlock` for editable/syntax-highlighted source files. Use `LogViewer` for
passive output; GitHub command markers and ANSI sequences must be parsed by the
provider adapter before rendering, without inventing unavailable output.
