# CodeBlock

A self-contained code surface. Hand it a string and it highlights the string —
no build-time pipeline, no pre-rendered markup to pass in. Set `editable` and
the same surface becomes an editor.

Read-only and editing are one Monaco model and view reconfigured, not two components
swapped, so toggling between them keeps the syntax colors, the layout and the
scroll position exactly where they were.

The active view keeps the same faint border as its neighbors. Text color identifies the selected view.

## Read-only

The default. `lang` accepts a language name, alias or extension and is resolved
against Monaco's language registry; each grammar loads on demand, so a
JSON block never downloads the Rust parser. Anything the registry doesn't
recognise renders as plain text rather than throwing — which is what you want
for a viewer pointed at arbitrary user files.

## Tabbed code examples

Use `TabbedContainer` for raised tabs that meet the code panel. Put the
language on the tab and the filename in the `CodeBlock` header.

## Editable

`editable` takes three values: `false` (read-only), `true` (always editable),
and `'toggle'` — read-only with an **Edit** button in the header. Escape leaves
editing, which doubles as the escape hatch from `Tab`-to-indent for keyboard
users.

`value`/`onChange` are controlled the same way as `Input`. There is no separate
commit callback: `onChange` fires per keystroke, and `onEditingChange` tells you
when the user left the editor if you want to save at that point instead.

## Unnamed content

Not everything you show is a file. A traceback pasted into a log viewer has no
filename worth labelling, so this one passes none — and with no `filename`
there is no header bar. Hover the block and Copy fades in over the top-right
corner instead, which is what you want for a traceback someone is about to
paste into an issue.

`lang` is still worth setting even when the content isn't source: a Python
traceback is close enough to Python that the grammar colors its paths, line
numbers and keywords usefully. `wrap` soft-wraps rather than scrolling
sideways, and `maxHeight` caps the block and scrolls inside it.

To drop the tools as well, pass `header={false}`.

## Loading and bundle cost

### Syntax colors for Markdown hosts

Existing source-mapped editors and Markdown renderers can use
`syntaxHighlightCss(scope)` with Highlight.js token classes. It provides the
Codex web light/dark palette and follows the host's CSS `color-scheme`, preserving
its font, surface, source text and layout. Set `color-scheme: light` or `dark` on
the themed container. The palette is independent of headings and links.

When flattening nested syntax spans to source offsets, pass their outer-to-inner
class arrays to `syntaxTokenClasses`. It preserves the innermost color and
inherited emphasis; concatenating classes alone can recolor a keyword inside
a template string. Unknown languages can remain ordinary unstyled text.

Monaco sits behind a dynamic import, so it never reaches the initial bundle
— importing `Button` from the kit costs nothing, and an app that renders no code
never downloads the editor. While that chunk is in flight the block renders a
plain `<pre>` with the same font, size, leading and padding, so its arrival is a
recolor rather than a reflow. That fallback is real server-rendered markup, so
the code is present in the HTML before any JavaScript runs.

## Browser workers

Configure Monaco's editor worker in your client entry point before mounting code
blocks. With Vite:

```ts
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
```

Keep this setup out of server entry points. If your app already configures
`MonacoEnvironment`, reuse that configuration. Other bundlers should use their
Monaco worker integration. The component uses basic language tokenizers; it
does not enable language-server workers or download code from a CDN.

## Theming

Syntax colors use Monaco's built-in `vs` and `vs-dark` themes. The editor
background stays transparent so the shell retains UIKit's code surface token.

The block follows `<html data-theme>` on its own, so it tracks the app's theme
whether or not a `ThemeProvider` is mounted above it. Pass `theme` to pin it.

## Props

| Prop                  | Type                         | Default | Description                                                                                                                                       |
| --------------------- | ---------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`               | `string`                     | —       | Code to show. Controlled; pair with `onChange`.                                                                                                   |
| `defaultValue`        | `string`                     | `''`    | Initial code when uncontrolled.                                                                                                                   |
| `onChange`            | `(value: string) => void`    | —       | Fires per keystroke while editing.                                                                                                                |
| `lang`                | `string`                     | —       | Language name, alias or extension. Falls back to `filename`'s extension. Unknown values render as plain text.                                     |
| `editable`            | `boolean \| 'toggle'`        | `false` | `'toggle'` shows an Edit/Done button in the header.                                                                                               |
| `editing`             | `boolean`                    | —       | Controlled editing state for `editable="toggle"`.                                                                                                 |
| `onEditingChange`     | `(editing: boolean) => void` | —       | Called when the editing state flips.                                                                                                              |
| `header`              | `boolean`                    | `true`  | Render the header bar.                                                                                                                            |
| `filename`            | `string`                     | —       | Shown in the header, and seeds language detection. Without one there is no header bar at all — the tools float over the top-right corner instead. |
| `showLang`            | `boolean`                    | `true`  | Show the language chip.                                                                                                                           |
| `copyable`            | `boolean`                    | `true`  | Show the Copy button.                                                                                                                             |
| `actions`             | `ReactNode`                  | —       | Extra header controls, before the built-in buttons.                                                                                               |
| `lineNumbers`         | `boolean`                    | —       | Controlled line-number gutter. Pinning it without `onLineNumbersChange` hides the toggle button, since it could never do anything.                |
| `defaultLineNumbers`  | `boolean`                    | `false` | Initial gutter state when uncontrolled.                                                                                                           |
| `onLineNumbersChange` | `(on: boolean) => void`      | —       | Called when the gutter is toggled.                                                                                                                |
| `maxHeight`           | `number \| string`           | —       | Caps the block; content scrolls inside.                                                                                                           |
| `minHeight`           | `number \| string`           | —       | Floor for the code area.                                                                                                                          |
| `wrap`                | `boolean`                    | `false` | Soft-wrap instead of scrolling horizontally.                                                                                                      |
| `theme`               | `'light' \| 'dark'`          | —       | Pin the theme instead of following `<html data-theme>`.                                                                                           |
| `className`           | `string`                     | —       | Extra classes on the outer frame.                                                                                                                 |
