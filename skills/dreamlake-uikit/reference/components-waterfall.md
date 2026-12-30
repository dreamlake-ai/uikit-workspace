# Waterfall

Use Waterfall to see what several parts of a robot were doing at the
same instant. You can follow a command from the controller to the gripper,
then open one joint and see how it moved.

A pinned camera keeps a highlighted icon and background without a border. Keyboard focus on the time ruler and divider uses the foreground color.

## Compare measurements with commands

**How far behind is the left gripper?** At **2.60 s**, it’s **69% open**.
The target is **55%**. Switch to **Timeline**. Both hands are closing.
Switch back to **Curves** and you’re still looking at a gap of 14 percentage
points at 2.60 s.

**Read a curve.** The solid blue line shows the measured value. The dashed
amber line shows the target. The example uses Dyna’s topic names with
synthetic values and timing. The follower responds to the leader 180 ms
later. A gripper value of 1 means fully open, shown here as 100%.

**Replay a sample.** The two grippers and the charts share one clock.
Drag the progress bar above Play, even with the panel folded. Hover over
the left camera or tab to its video button to see the orange ray.
Select the button to keep the ray and the field of view visible while you scrub.

**Resize the panel.** Drag the handle above the ruler. The stage blocks stay
24 px high. Drag down to see fewer tracks, then scroll to the other tracks.
The ruler stays in view. Drag back up to show all the tracks. The panel stops
at the last one. Double-click the handle to restore the initial height.

You can also focus the handle and use **↑** and **↓**. **Home** and **End**
select the minimum and maximum heights. Your playback time stays the same.

**Open a topic.** Select **L Position** to focus its plot. Use the back
button in the path row to return. The chevron beside the name opens the
three axes together. They share a scale, so a 10 mm change has the same
height on each one. Use the **Z** menu to read **X** without opening the topic.

**Follow one joint.** Try this with **Joints** closed and the clock at 2.60 s.

1. Type `J4` in the search field above the topics. Two rows appear, one per arm.
2. Select **Collapse waterfall** and step forward once. The clock reads **2.62 s**.
3. Open the panel again. Both J4 rows are still visible at the new time.
4. Press Escape in the search field. **Joints** returns to its closed state.

**Find a topic.** You can also search for a full path. Paste
`/observations/ee_pose_leader_left_abs_se3`. It matches two rows because
the pose contains both position and orientation. You can search either
the measurement or the command path. Clear the filter to restore the
rest of the tree.

**See the shared folder.** The path row below Search shows the shared
`/observations/` prefix. Inside a branch it becomes a back button.
Hovering over a row highlights it without changing the time.

**Slow down a movement.** Choose **0.5×** beside Play to watch the arms at
half speed. The clock still counts seconds in the recording, and one step
still advances one sample. Follow the blue line from the time on the ruler
to the actions below it. At either end, the pointer keeps the label inside
the ruler while the line stays at the exact time.

The ruler is shared with [Timeline](/components/timeline/). The tick marks
meet a horizontal line just above the tracks. The time, pointer and playhead
use the same blue (`#23aaff`) without an outline. The label grows to fit
the formatted time. Monospaced digits keep the clock steady as it changes.

Set `--waterfall-switch-inset: 0px` on the floating controls to align the
view switch with the left edge of a panel that already has a gutter.

**Inspect an instant.** Drag on the ruler or a curve. The badge follows
the playhead and shows the same time in both views.
With the ruler focused, Left and Right move one sample. Home and End jump
to the first and last samples. Space plays or pauses the recording.
Select **Taller curves** to give each plot more height. Turn off **Readings**
to leave more room for the curves on a narrow screen.

## Use your own playback controls

The replay above passes a DOM element to `transportHost` so the view
switch sits at the lower left and Play stays centered over the scene.
In Timeline, actions appear between the ruler and the phase blocks. The playhead
ends at the last track. Switch to Curves to see the height and readings
controls. Hover or focus a button to see its action. Playback hints open
above the progress bar.
`CameraTile` fills its tile by default. Pass `fit="contain"` to preserve the
whole image. Use `pinned` and `onPinnedChange` to control the frustum in
your renderer. Pass `onRayVisibleChange` to show the camera ray on hover
or keyboard focus. Pinning the frustum keeps the ray visible after you move
away. The renderer supplies the camera pose and the hit point.

**Where do the controls go without a scene?** Switch from **Attached**
to **Detached** in this example. Attached gives the controls and the plot one border.
Detached leaves a gap. Both keep the same time when you switch views.
The example uses synthetic signals on Dyna topic paths. Folding releases the 300 px plot and leaves one unboxed playback strip. Open **Joints** and scroll
inside the plot to see all 14 joints.

The clock belongs to your app. A player that already has a play button
can add a plot or a timeline without getting a second set of controls.

| To see | Mount | Pass |
| --- | --- | --- |
| Values over time | `WaterfallCurves` | `signals` and optional `groups` |
| Actions and intervals | `WaterfallTimeline` | `phases` and optional `lanes` |
| Both views with a switch and controls | `Waterfall` | `playback`, `signals` and `phases` |

Share the current time between the controls and the visible panel. Both
panels take `currentTime` and `duration` in seconds and call `onSeek`.
If the user can switch views, keep the curves mounted with `hidden` to
remember the search, open branches and selected axes.

```tsx
const clock = { currentTime, duration, onSeek, onStep, playing, onTogglePlay }

<MediaTransport playing={playing} onTogglePlay={onTogglePlay} onStep={onStep} />
<WaterfallCurves {...clock} signals={signals} hidden={showPhases} />
{showPhases && <WaterfallTimeline {...clock} phases={phases} />}
```

## Animate between samples

The robot can move between two measurements. Keep the full time for
animation and round only the text in the badge. Here the carriage moves
80 mm between **40 ms** and **120 ms**. At **80 ms** the last keyframe
still says **0 mm**. The animated carriage is halfway across, at **40 mm**.

Drag the ruler slowly. The top marker holds the last keyframe. The lower
one follows the pointer. Select **Go to 80 ms**, then step back or forward
to visit the actual keys. Playback runs at 5% speed so you can see the gap.

```tsx
import { sampleSpan } from '@dreamlake/uikit'

const times = [0, 0.04, 0.12, 0.16]
const x = [0, 0, 80, 80]
const span = sampleSpan(times, 0.08)
if (span) {
  const { from, to, alpha } = span // 1, 2, 0.5
  const position = x[from] + (x[to] - x[from]) * alpha // 40 mm
}
```

`sampleSpan` accepts ascending timestamps in seconds, including unevenly
spaced keys. At a key, both indices point to that sample and `alpha` is
zero. An empty series or a time outside the recording returns `null`.
Use linear interpolation for position and spherical interpolation (slerp)
for rotation quaternions. Hold the last event or camera frame until the
next one arrives. The readings in **Curves** show the nearest recorded
sample. At a tie, they show the earlier one.

## Choose what shares a strip

Keep axes together when they measure the same quantity on the same part
and can share a scale. Give the other arm its own rows.

| Signal | What goes in one row |
| --- | --- |
| Tool position | X, Y and Z in millimeters |
| Tool orientation | The four components of a unit quaternion |
| Gripper opening | One percentage |
| Joint angle | One joint in radians. The **Joints** branch holds both arms. |

**Choose a common scale.** All axes of a signal share a vertical range.
Group related signals with `parentId` to share a scale among siblings
with the same unit. Use the same `scaleGroup` name to compare signals
across branches. Set `scaleGroup: false` on a signal to scale it separately.
Without a group, each signal has its own range.

The range includes measurements and targets, even on hidden rows. Filtering
for J4 therefore keeps the height of its curve unchanged. If you know the
physical limits, set `range` on the signal. A shared scale covers the
combined ranges. Keep unit labels consistent, such as `mm` for both arms.

**Connect the clock.** The parent supplies the current time and decides
what happens when you play, step or seek. Samples can be 20 ms apart in
one recording and 10 ms in another. For irregular recordings, supply
`playback.onStep` to visit the next or
previous sample. Left and Right use that callback on both the ruler and
the folded seek bar. Up and Down use `playback.step` in seconds.
The ruler sends a seek when you release the pointer. Set `seekWhileDragging`
to update a scene during the drag.

Each axis has a `measured` array and an optional `target` array, indexed
by the row’s ascending sample times in seconds. Use `NaN` for a missing
value. The curve breaks at that sample. Unavailable readings show a dash.
When appending samples, pass a new `signals` array with new objects for the
rows that changed. Give each group and signal a unique ID. Keep these IDs
stable so open branches stay open. Within a signal, each axis needs a
distinct label so the selected reading identifies one component.

```tsx
const time = [0, 0.5, 1]
const position = {
  id: 'left-position',
  parentId: 'tools',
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
  groups={[{ id: 'tools', label: 'Tool position' }]}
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

**When did you intervene?** Open **User actions** to see what you did alongside the robot’s phases and readings. Drag across the ruler. You’ll see one seek when you let go. Select its time to inspect that moment. The player moves the clock without issuing the command again.

```tsx
import { createUserActions, WaterfallPlayer } from '@dreamlake/uikit'

function Trial({ sim, playback, phases }) {
  const [actions] = useState(() => createUserActions('Drag the arm or move the mug'))
  return <>
    <Scene onGrab={part => actions.record(sim.time, 'Grab ' + part)} />
    <WaterfallPlayer userActions={actions} playback={playback} phases={phases} />
  </>
}
```

Keep one history per player. Record accepted inputs in simulation seconds. The player handles its own transport controls. Call `actions.reset()` when the scene starts a new trial. The list keeps the last 256 actions in input order, including actions that share a timestamp. Nearby inputs share a diamond. Select the diamond to inspect them. Open **User actions** to see each one. Only the current trial has active markers. Closing the page clears the list.

**Does selecting a phase run it?** The application decides. Compare the
same action in two views of Coffee Pick.

| Open | Select **Pour milk** in **Timeline** |
| --- | --- |
| [Recorded trial](https://dreamlake.ai/fortyfive/artifacts/coffee-pick-state) | The player moves to the first sample of the pour and stays paused. |
| [Simulation](https://docs.dreamlake.ai/bundles/) | The robot pours the milk, puts the pitcher down and stops before picking up sugar. |

For a recording, omit `onPhaseSelect`. A phase calls `playback.onSeek` with
its start time. For the simulation, pass the command to `onPhaseSelect`.
Dragging the ruler always calls `onSeek`. Keep that callback free of
commands to a robot.

To add **Stop** to the control bar, pass `playback.onStop`. In a
simulator, cancel any pending seek, pause the clock and restore the
initial state in this handler. Use `onSeek` to inspect a frame and
leave playback paused until the user presses **Play**.

[Media Transport](/components/media-transport/#name-the-steps) and
[Timeline](/components/timeline/) use the same segment format.

### Playback props

| Prop | Purpose |
| --- | --- |
| `playback` | Pass `currentTime` and `duration` in seconds, `playing`, `onTogglePlay` and `onSeek`. Optional `step` defaults to 0.01 s. Supply `onStep`, `onStop` or `onSkip` to add the corresponding buttons. |
| `playback.playbackRate`, `playback.onPlaybackRateChange` | Supply the rate and change handler to show the speed menu. Your clock multiplies elapsed time by the selected rate. The default is 1. |
| `playback.playbackRates` | Choose the available speeds. Defaults to `[0.25, 0.5, 1, 1.5, 2]`. The menu also includes the current rate. |
| `playback.continuous` | Drag to any time, including between samples. Defaults to true. Set to false to snap to `step`. |
| `playback.seekWhileDragging` | Send intermediate seeks on the plot or ruler. Defaults to false. Use true for an interactive scene. |
| `playback.formatTime`, `playback.formatTick` | Use `formatTime` for the bar and ruler badge, and `formatTick` for tick labels. Both functions receive seconds. |
| `signals` | One `WaterfallSignal` per strip. Supply an `id`, `part`, `quantity`, `time` and `axes`. Use `range` to fix the vertical scale, `precision` for decimal places and `defaultAxis` for the initial reading. |
| `groups` | Each branch has an `id` and `label`. Nest it with `parentId`. Set `defaultExpanded: false` to start folded. |
| `disclosure` | Supply `{ expanded, onExpandedChange }` to keep controls visible when the plot folds. Add `scrubber: true` for a compact seek bar. |
| `leading`, `tools` | Place extra controls before or after playback, such as a camera button. |
| `onPhaseSelect` | Handle a selected phase in the app. Omit to seek to its start. |
| `userActions` | Pass the result of `createUserActions()` to show the interaction history in Timeline and Curves. |
| `phases`, `lanes` | Named intervals on the same clock. `activePhaseId` overrides the phase under the playhead. Use `null` to clear the highlight. |
| `view`, `onViewChange` | Control the view from the parent. Values are `curves` and `timeline`. |
| `defaultTall` | Start with taller plots. The default is compact. |
| `readings`, `onReadingsChange` | Control the [number pairs](/components/number-pair/) from the parent. Use `defaultReadings={false}` to start with them hidden. |
| `searchable` | Show the signal filter. Defaults to true. |
| `transportHost` | A DOM element for the floating controls. Set `disclosure.scrubber` to keep the progress bar visible while the panel is open or folded. |
| `resizeEdge` | Set `"top"` for a bottom dock or `"bottom"` for an inline panel. Each view remembers its own height. |
| `resizeMaxHeight` | Optional limit in CSS pixels for the drag and keyboard controls. Use the available space in the cell to leave room for the scene. |
| `transport` | `"attached"` shares the panel border. `"detached"` places the controls above the panel with a gap and is the default. |
| `height` | Initial height for Curves and upper limit for Timeline, in pixels or CSS units. Extra rows scroll inside the panel. Give the parent a fixed height to keep the page steady when you fold it. |
| `keyboard` | Set to false when a containing player handles shortcuts. The focused ruler still handles its own keys. |

## Plot a run

For an event log, pass `logData` and `getIcon` instead of `playback`.
Use the same clock for every row. A log can contain both spans and instants.

- **Duration bars** — rows with `startTime` + `duration` render as a bar
  spanning that interval.
- **Instant events** — rows with a bare `time` render as a single dot on the
  axis.
- **Event streams** put several instants on one row. Supply `eventTimes`
  in seconds. For example, `[0, 0.04, 0.12]` places the third event at
  120 ms. Selecting a diamond seeks to its timestamp. On a crowded row,
  adjacent diamonds can share a marker. Use the arrow keys on that row
  to visit each distinct time.

The hierarchy is built from `parentId` (a root row has `parentId: null`).
Search the left pane by `label`. Use the buttons in the field for case
sensitivity or a regular expression. Clear the query to restore the tree.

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
side, subject to `minWindow` and `maxWindow`. A single event starts in a
one-second window. A 120 ms recording spans 132 ms with padding. Empty
data uses a 33-second fallback. As a recording
grows, the ruler follows the incoming events until you pan or zoom. Your
chosen window then stays in place while data arrives or you filter rows.

`panelWidth` sets the requested list width. Dragging the divider calls
`onPanelWidthChange`. If the container narrows, the plot keeps at least
`minPlotWidth` pixels or half the container, whichever is smaller. When
there is room again, the list returns to the width you chose.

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
| `formatPlayhead` | `(seconds: number) => string` | — | Show a time label on the playhead. |
| `showNavigation` | `boolean` | `true` | Hide the floating navigation buttons with `false`. Wheel pan and zoom remain available. |
| `minPlotWidth` | `number` | `120` | Reserve room for the plot in pixels, up to half the available width. |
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

Each row extends `TreeDataItem`. Give it a single time, a list of event
times or a start time and duration.

| Field           | Type                                                                         | Description                                                     |
| --------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `id`            | `string`                                                                     | Unique row id. Referenced by children via `parentId`.           |
| `parentId`      | `string \| null`                                                             | Parent row id, or `null` for a root row.                        |
| `label`         | `string`                                                                     | Text shown in the tree and used by search.                      |
| `etype`         | `'task' \| 'attempt' \| 'info' \| 'step'`                                    | Row category — handy for choosing an icon.                      |
| `icon`          | `'history' \| 'file-code' \| 'bot' \| 'check-circle' \| 'pause-circle'`      | Optional built-in icon hint.                                    |
| `startTime`     | `number`                                                                     | Bar start time, in seconds. Pair with `duration`.               |
| `duration`      | `number`                                                                     | Bar length, in seconds. Pair with `startTime`.                  |
| `eventTimes` | `readonly number[]` | Instants in seconds. Pass a new array when the stream changes. |
| `time`          | `number`                                                                     | Instant-event time, in seconds. Renders a dot instead of a bar. |
| `createTime`    | `number`                                                                     | Optional creation timestamp metadata.                           |
| `color`         | `'blue' \| 'green' \| 'orange' \| 'gray-light' \| 'gray-medium' \| 'purple' \| 'waiting' \| 'working' \| 'blocked' \| 'done' \| 'failed'` | Bar / dot tone. The last five are a [status](reference/style-guide-color.md#status): a running bar uses the brand accent. A finished bar has a neutral outline and a lighter fill. |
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

## Phase styling and action metadata

Pass `blockPalette` and `renderSegment` to Waterfall or WaterfallTimeline. Use `timelinePadding` for trailing space shared by all lanes. Compare [the four palettes and render hooks](/style-guide/timeline-blocks/).

The User actions lane sits above the phases. A diamond marks a time. Nearby actions share one diamond and remain individually selectable in its popover. Call `actions.record(time, label, detail, metadata)` to store a detail string and an optional object. Pass `actionPlugins.renderMarker(items)` and `actionPlugins.renderMetadata(event)` to customize their presentation. History keeps previous runs accessible.
