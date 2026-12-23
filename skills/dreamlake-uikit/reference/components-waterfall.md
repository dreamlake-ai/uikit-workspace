# Waterfall

Use a Waterfall to see what happened at the same time. Each row has a
name on the left and an interval or event on the right. Move along the
time axis to compare rows at the same instant.

## Compare measurements with commands

A robot can take a moment to follow a command. Play the example or choose
**Grasp** and drag the slider. The dashed line shows the command. The solid line shows the measured
opening a moment later. Both lines use the same scale within each row. Turn off **Show readings** to see when each topic has data.

This example uses Dyna's topic names with **synthetic values and timing**.
Each row pairs a `follower` measurement with the corresponding `leader`
command. Both grippers report opening from 0 to 1. We show it as a
percentage, where 100% means fully open. The other rows show joint 1
in radians and the tool's height in millimeters.

Search for `/observations/gripper_follower_left_normalized`. The shared
`/observations/` path appears once above the rows. You can still search
for the entire topic, even when the name on screen is short. Hover over
a pair to see both paths.

To add readings, pass `renderRowInsert`. It receives the row and the time
under the pointer. When you leave the plot it follows `temporalCursor`
again. The [Number Pair](/components/number-pair/) in each row uses the
same time as the [playback controls](/components/media-transport/#name-the-steps).

## Plot a run

Choose a row type by the timing information you have.

- **Duration bars** — rows with `startTime` + `duration` render as a bar
  spanning that interval.
- **Instant events** — rows with a bare `time` render as a single dot on the
  axis.

The hierarchy is built from `parentId` (a root row has `parentId: null`).
Collapsible parents can be expanded and collapsed in the tree; the search bar
at the top of the left pane filters rows by `label` (with case-sensitive and
regex toggles).

## Inspect a run

The Waterfall keeps track of the part of the run you can see.

- **Zoom** — `Shift`/`Alt` + mouse wheel zooms the time axis in and out around
  the cursor. Tune the feel with `zoomFactor`, and clamp the range with
  `minWindow` / `maxWindow`. Zoom-out is unlimited by default. The bottom
  duration drag control uses the same limits. Pass a finite `maxWindow`,
  such as `maxWindow={3600}`, to cap the visible window at one hour.
- **Resize** — drag the divider to resize the entry pane. Focus it and press
  Left/Right to move by 10px, Shift+Left/Right by 50px, or Home/End to reach
  its bounds. `resizable={false}` hides the divider.
- **Pan** — drag horizontally (or use the navigation controls at the bottom)
  to scroll through time while staying at the current zoom.
- **Mark** — click a bar or event to drop a time marker
  (`T1`, `T2`, …) for measuring against. Click a marker again to remove it.
  With `onTemporalCursorChange`, click a bar, event or the ruler to seek instead.
  Focus the ruler and use the arrow keys to step through time. Hold Shift for larger steps.
  Home and End seek to the edges of the visible window.
- **Hover** — hovering a row in either pane highlights its counterpart in the
  other. The highlight is continuous across the divider: only the outside
  corners are rounded, including when hovering a whole subtree.

The initial window fits the complete `logData` time span with 5% padding on each
side, subject to `minWindow` and `maxWindow`. A single instant event starts in a
one-second window; empty data uses a 33-second fallback. Fitting happens on mount,
so search, expansion, and subsequent data rerenders preserve your pan and zoom.

`panelWidth` sets the initial requested width; changing it resets that request.
User resizing is managed internally and calls `onPanelWidthChange`. Container
resizing clamps the visible width without discarding the request: the timeline
keeps 120px, or half the width in containers narrower than 240px. The preferred
minimum is relaxed when necessary.

## Trace an agent run

A small agent run trace: a root task, two attempts, and the steps inside each.
Duration bars use varied `color` tones; the halt, checkpoint, and completion
rows are instant `time` events. `getIcon` returns a small
[lucide](https://lucide.dev) icon per row based on its `etype`.

The `<Waterfall>` fills its container, so wrap it in a fixed-height element
(here `360px`).

## Props — `WaterfallProps`

| Prop                     | Type                               | Default         | Description                                                         |
| ------------------------ | ---------------------------------- | --------------- | ------------------------------------------------------------------- |
| `logData`                | `LogItemType[]`                    | —               | Rows to render. Hierarchy comes from each row's `parentId`.         |
| `getIcon`                | `(item: LogItemType) => ReactNode` | —               | Returns the icon shown for a row in the tree.                       |
| `panelWidth`             | `number`                           | `300`           | Initial requested pane width in px; changing it resets the request.                            |
| `resizable` | `boolean` | `true` | Enable mouse and keyboard resizing of the entry pane. |
| `minPanelWidth` | `number` | `160` | Preferred minimum entry width in pixels, relaxed on narrow containers. |
| `maxPanelWidth` | `number` | `Infinity` | Maximum entry width in pixels; timeline space is also reserved. |
| `onPanelWidthChange` | `(width: number) => void` | — | Called after a user resize with the clamped pixel width. |
| `labelPrefix` | `string` | — | Use `"auto"` for the shared folder path or supply an exact prefix common to all labels. |
| `formatRowLabel` | `(name, context) => string` | — | Shorten the part after the prefix. Search uses the original label. |
| `renderRowHeader` | `(context) => ReactNode` | — | Place a header above the list. Include `context.prefix` to display the common path. |
| `renderRowInsert` | `(row, context) => ReactNode` | — | Append content after any existing row actions. Return `null` to skip a row. |
| `renderRowTrack` | `(row) => ReactNode` | — | Fill a duration bar with your own trace. Return `null` for a standard bar. |
| `temporalCursor`         | `number`                           | —               | Controlled time position of the interactive cursor.                 |
| `onTemporalCursorChange` | `(time: number) => void`           | —               | Called when you click a bar, event or ruler to seek.                           |
| `hoveredId`              | `string \| null`                   | —               | Controlled hovered row id. Falls back to internal state if omitted. |
| `onItemHover`            | `(id: string \| null) => void`     | —               | Called when the hovered row changes.                                |
| `minWindow`              | `number`                           | `0.01`          | Minimum zoom window duration, in seconds.                           |
| `maxWindow`              | `number`                           | `Infinity` | Maximum zoom window duration, in seconds.                           |
| `zoomFactor`             | `number`                           | `1.1`           | Multiplier applied per wheel-zoom step.                             |
| `enabled`                | `boolean`                          | `true`          | Enable wheel pan/zoom handling.                                     |
| `children`               | `ReactNode`                        | —               | Extra content rendered inside the timeline (e.g. custom overlays).  |
| `className`              | `string`                           | —               | Extra classes on the outer wrapper.                                 |

The row callbacks share a `WaterfallRowContext`. Its `time` is in seconds
and is `null` without a pointer or playhead. `panelWidth` is the current
list width in pixels. `prefix` stays the same while you search or collapse
rows.

## Row shape — `LogItemType`

A row is either an instant event (`time`) or a duration bar
(`startTime` + `duration`). It extends the shared `TreeDataItem`, so `id`,
`parentId`, and `label` come from there.

| Field           | Type                                                                         | Description                                                     |
| --------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `id`            | `string`                                                                     | Unique row id. Referenced by children via `parentId`.           |
| `parentId`      | `string \| null`                                                             | Parent row id, or `null` for a root row.                        |
| `label`         | `string`                                                                     | Text shown in the tree and used by search.                      |
| `etype`         | `'task' \| 'attempt' \| 'info' \| 'step'`                                    | Row category — handy for choosing an icon.                      |
| `icon`          | `'history' \| 'file-code' \| 'bot' \| 'check-circle' \| 'pause-circle'`      | Optional built-in icon hint.                                    |
| `startTime`     | `number`                                                                     | Bar start time, in seconds. Pair with `duration`.               |
| `duration`      | `number`                                                                     | Bar length, in seconds. Pair with `startTime`.                  |
| `time`          | `number`                                                                     | Instant-event time, in seconds. Renders a dot instead of a bar. |
| `createTime`    | `number`                                                                     | Optional creation timestamp metadata.                           |
| `color`         | `'blue' \| 'green' \| 'orange' \| 'gray-light' \| 'gray-medium' \| 'purple'` | Bar / dot tone.                                                 |
| `isCollapsible` | `boolean`                                                                    | Whether the row can be collapsed in the tree.                   |
| `hasStripes`    | `boolean`                                                                    | Render the bar with a striped fill.                             |
| `isHaltedStep`  | `boolean`                                                                    | Mark a row as a halted step (e.g. error / rate-limit stop).     |

## Release note — 0.1.15

- The entry-pane divider supports dragging and accessible keyboard resizing.
- Responsive width limits retain usable timeline space and preserve the requested width.

## Release note — 0.1.14

- The initial viewport fits the input events instead of the fixed demo window.

- Hovered rows now join squarely at the pane divider; outer corners remain rounded.
- `maxWindow` defaults to `Infinity` instead of ten times the built-in timeline duration.
- Wheel and duration-drag zoom both respect explicit `minWindow` and `maxWindow` values.
