# @dreamlake/uikit

React UI component library for DreamLake applications.

## Install

```bash
npm install @dreamlake/uikit
```

Peer dependencies: `react`, `react-dom`, and `lucide-react` (icons).

## Setup

The components are styled with **Tailwind CSS v4**. The package ships its
design tokens and `uikit-*` utility definitions as Tailwind source
(`styles.css` with an `@theme` block), which your app's Tailwind compiles.
Add this to your app's main stylesheet:

```css
@import 'tailwindcss';
@import '@dreamlake/uikit/styles.css';
@source "../node_modules/@dreamlake/uikit/dist/**/*.js";
```

The `@source` line points at the built bundle (`dist`) because, after the
package is built, the utility class strings the components use live in the
compiled JS — Tailwind needs to scan them to generate the matching CSS.
Adjust the relative path to your stylesheet's location. Dark mode flips
automatically via `[data-theme="dark"]` on `<html>`.

```tsx
import { Button, cn } from '@dreamlake/uikit'
```

## Components

- **Avatar** — User/entity avatar with fallback initials
- **BreadcrumbTree** — Hierarchical breadcrumb navigation
- **CodeBlock** — Syntax-highlighted code surface that can switch into an editor
- **Dialog** — Modal dialog with overlay
- **FilterBar** — Composable filter controls
- **Menu** — Dropdown and context menus
- **ProfileCard** / **ProfileLayout** — User profile display
- **ResizableLayout** — Draggable split panes
- **Select** — Dropdown select input
- **SideNav** — Collapsible sidebar navigation
- **Tabs** — Tab panel container
- **Tag** — Label/chip component
- **Switch** / **Toggle** / **ToggleButtons** / **PillRadio** / **ChipMulti** / **SlideToggle** / **ThemeModeToggle** — Toggles, square by default; `shape="round"` or a `*Round` preset (`SwitchRound`, `ToggleRound`, …) keeps the stadium look
- **VirtualList** / **VirtualListFlow** — Virtualized scrolling lists

## Terminal images

Use the optional `@dreamlake/uikit/terminal` entry with `@xterm/xterm@6.0.0`
and `@xterm/addon-image@0.9.0`. Open xterm with `allowProposedApi: true`.
Give each PTY connection a writer and route all its binary output through it.

```ts
import { terminalImages } from "@dreamlake/uikit/terminal";

const images = terminalImages(term, isCurrentConnection, sendInput);
function onOutput(bytes: Uint8Array) {
  images.write(bytes, () => acknowledge(bytes.byteLength));
}
// On connection teardown, before reusing or disposing xterm
images.dispose();
```

The host owns transport, flow control, terminal reset and disposal. Check
connection state before acknowledging or sending probe replies. Keep
`.xterm .xterm-image-layer { pointer-events: none; }` in the host stylesheet
so selections reach the terminal. xterm retains its image addon across
connections. Reset the terminal when clearing private scrollback.

The writer lazily handles SIXEL (`ESC P … q`) and iTerm2 OSC 1337 single
inline files, with a 2 MiB limit per payload, 4,096 pixels per side, a
4-million-pixel budget and a shared 16 MB cache. Use `img2sixel plot.png`
or `imgcat plot.png` in a direct shell. Automatic detection can fail before
the first image. Multiplexers may filter escape sequences. A separate
Kitty subset accepts chunked direct PNG sidebar previews with explicit cell
sizes and placement IDs (2 MiB, 1,048,576 pixels each, 16 entries and
2,097,152 pixels total). File paths, general Kitty commands and multipart
iTerm2 files are unsupported. Always include useful text alongside plots.

## Documentation

[uikit.dreamlake.ai](https://uikit.dreamlake.ai)

### Inspect playback

Use the handle on the player edge to resize each view. The arrow keys resize a focused handle. Double-click it to reset. Folding keeps the current time and playback speed. In recordings with signals, select a name under **Curves** to focus it, then select the path below Search to return to its parent. The chevron expands individual axes. The shared topic path appears above the list when available.

Pass a mounted element to `WaterfallPlayer.transportHost` to float playback over a scene. Position the host at the bottom of the preview and pass `disclosure.scrubber` for a progress bar above playback. The timeline badge points at the cursor when it reaches either edge. The panel uses `--wf-panel-radius` and `--wf-search-inset` to keep the search field concentric.

Wrap a video or image in `CameraTile` with a `label`, `pinned` and `onPinnedChange`. The camera button appears on hover or keyboard focus and stays available on touch devices. The default fit is `cover`. Use `fit="contain"` to preserve the entire image. The host renders the frustum and handles calibration.

## License

MIT
