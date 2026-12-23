# Waterfall

A Waterfall puts several signals on the same clock. You can see when a
gripper starts to close, how long it takes to follow a command and what
the rest of the robot is doing at that moment.

## Compare measurements with commands

At **2.60 s**, the left gripper is **69% open**. Its target is **55%**.
Switch to **Timeline**. The hand is partway through **Close** during
**Grasp**. Switch back to **Curves** and the same two numbers are still there.

**Read a curve.** The solid blue line shows the measured value. The dashed
amber line shows the target. The example uses Dyna’s topic names with
synthetic values and timing. The follower responds to the leader 180 ms
later. A gripper value of 1 means fully open, shown here as 100%.

**Choose an axis.** Select **Z** next to the left position and choose **X**.
The two numbers now describe X. Y and Z stay visible for comparison. Use
**Taller curves** to give the plots more room. The names and numbers stay
on one line. On a narrow screen, **Measured** and **Target** take the
space they need from the topic prefix. Long names shorten first, so you can
still see the unit. Turn off **Readings** to give the curves more room.

**Compare one joint.** Enter **J4** in **Filter signals** to see the left
and right joints on separate lines. Each reading keeps its sign and decimal
places as you narrow the window. Set `precision` on the signal to choose how
many decimal places to show. Allow space for the minus sign when you choose
a unit and precision for your own data.

**Find a topic.** Open **Filter signals** and paste
`/observations/ee_pose_leader_left_abs_se3`. It matches two rows because
the pose contains both position and orientation. You can search either
the measurement or the command path. Hover over a name to read both paths.

**Move through time.** Use the controls above the ruler. Drag along the
ruler or a curve and release to seek. With the ruler focused, use the arrow
keys to step, Home or End to jump, and Space to play or pause. In
**Timeline**, select a phase to jump to its start. The width of each block
shows its duration. Gaps have no block.

## Choose what shares a strip

Keep axes together when they measure the same quantity on the same part
and can share a scale. Give the other arm its own rows.

| Signal | What goes in one row |
| --- | --- |
| Tool position | X, Y and Z in millimeters |
| Tool orientation | The four components of a unit quaternion |
| Gripper opening | One percentage |
| Joint angle | One joint in radians. Choose **All joints** to see J1 through J7 on each arm. |

Use `signals` and `playback` for sampled data. The parent owns the clock.
Each axis has a `measured` array and an optional `target` array, indexed
by the row’s ascending sample times in seconds. Use `NaN` for a missing
value. The curve breaks at that sample. Unavailable readings show a dash.

```tsx
const time = [0, 0.5, 1]
const position = {
  id: 'left-position',
  part: 'Left',
  quantity: 'Position',
  unit: 'mm',
  time,
  defaultAxis: 'Z',
  axes: [
    { label: 'X', measured: [90, 105, 120] },
    { label: 'Y', measured: [36, 36, 36] },
    { label: 'Z', measured: [10, 38, 60], target: [10, 45, 60] },
  ],
}

<Waterfall
  playback={{ currentTime, duration: 1, playing, onTogglePlay, onSeek }}
  signals={[position]}
  phases={[
    { id: 'reach', label: 'Reach', start: 0 },
    { id: 'lift', label: 'Lift', start: 0.5 },
  ]}
/>
```

Pass `phases` to add **Timeline**. Set `defaultView="timeline"` to open
there first. If you supply phases alone, the player shows only the timeline.
Use `lanes` to align other intervals with the phases. Each lane has an
`id`, a `label` and a list of `intervals` in seconds.

To run an action when a user selects a phase, supply `onPhaseSelect`.
Otherwise selection calls `playback.onSeek` with the start time.
[Media Transport](/components/media-transport/#name-the-steps) and
[Timeline](/components/timeline/) accept the same segment format.

### Playback props

| Prop | Purpose |
| --- | --- |
| `playback` | Pass `currentTime` and `duration` in seconds, `playing`, `onTogglePlay` and `onSeek`. Optional `step` defaults to 0.01 s. Supply `onStep` or `onSkip` to add the corresponding buttons. |
| `signals` | One `WaterfallSignal` per strip. Supply an `id`, `part`, `quantity`, `time` and `axes`. Use `range` to fix the vertical scale, `precision` for decimal places and `defaultAxis` for the initial reading. |
| `phases`, `lanes` | Named intervals on the same clock. `activePhaseId` overrides the phase under the playhead. Use `null` to clear the highlight. |
| `view`, `onViewChange` | Control the view from the parent. Values are `curves` and `timeline`. |
| `defaultTall` | Start with taller plots. The default is compact. |
| `readings`, `onReadingsChange` | Control the [number pairs](/components/number-pair/) from the parent. Use `defaultReadings={false}` to start with them hidden. |
| `searchable` | Show the signal filter. Defaults to true. |
| `keyboard` | Set to false when a containing player handles shortcuts. The focused ruler still handles its own keys. |

## Plot a run

For an event log, pass `logData` and `getIcon` instead of `playback`.
Choose a row type by the timing information you have. The tree, pan and
zoom controls below apply to event logs.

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
