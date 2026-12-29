# Media Transport

Which parts of your example should move together? Give them one clock
and one set of controls. If I pause one trial to watch another one catch
up, each trial needs its own clock.

Use `MediaTransport` for Play and Pause. Add stepping when you know what
one step means. To inspect a run one tick at a time, you can start with
[just the buttons](#inspect-a-tick).

Tab to the time ruler to see the neutral focus outline.

## Player

Pass `timeline` to show the elapsed time and duration. Add `onSeek` to
let people move through the recording. With named steps, the controls sit
above the same ruler as [Timeline](/components/timeline/). Follow the blue
line from the timestamp to the step that is playing. Without steps, a
slider sits between the times.

The example uses tenths of a second and custom start and end icons.
Focus the ruler and use ← or → to step. Home and End jump to the
endpoints. Press Space to play or pause.

**Pause** holds the current frame. **Stop** returns to the first frame
and leaves playback paused. Drag the ruler to inspect another frame.
Press **Play** when you want to continue.

## Find an event

Use `MediaScrubber` to show when events happened in a recording. Each
amber diamond marks an instant. You can drag anywhere between the events.

**How do I visit contacts that happened close together?** Five contacts
occur between 2.10 and 2.22 s. The rail combines markers when they overlap.
The buttons still visit every contact.

1. From **2.75 s**, step back once. The last contact was at **2.22 s**.
2. Focus the slider and press Left. You’re now at **2.19 s**.
3. Press Up. The clock reads **2.20 s**, between two contacts.

The seek track and handle use the brand accent. Set `--scrubber-fill` to change both.

Pass the same `onStep` to the buttons and the scrubber. It decides what
Left and Right do. `step` sets the time increment for dragging and for Up
and Down. Omit `onStep` to use that increment for all four arrows.
For [animation between samples](/components/waterfall/#animate-between-samples),
set `continuous` on `MediaScrubber`. Dragging then sends the full time
while arrow keys still visit the steps you chose.

Pass the time in seconds as `value`. When `onSeek` fires, update the same
clock that drives playback. If you already draw a time axis, place
`TimelineMarkers` inside a relatively positioned track and pass the visible
`start` and `end`. For several topics, put the timestamps on each
[Waterfall](/components/waterfall/) row as `eventTimes`.

## Name the steps

Use `timeline.segments` when someone wants to jump to a particular step.
The width of each block shows how long the step lasts. Click **Lift** to
jump to 4 seconds. Drag along the ruler to choose a time inside a step.

```tsx
<MediaTransport
  playing={playing}
  onTogglePlay={toggle}
  timeline={{
    currentTime: time, duration: 10, onSeek: setTime,
    segments: [
      { id: "reach", label: "Reach", start: 0 },
      { id: "grasp", label: "Grasp", start: 2 },
      { id: "lift", label: "Lift", start: 4 },
      { id: "release", label: "Release", start: 8 },
    ],
  }}
/>
```

To run one action in a simulation, pass `timeline.onSegmentSelect`.
It receives the selected segment. Your controller decides when the action
ends. Use `activeSegmentId` to highlight the running action and set it to
`null` when the controller stops.

A segment ends at the next start or at the end of the timeline. Set
`end` in seconds to leave a gap. An interval that overlaps the next
one stops at the next start. Use `shortLabel` for narrow segments.
The full `label` is still available to screen readers.

If you already have a time ruler, place `TransportSegments` below it.
Pass `segments`, `currentTime` and `duration` on the same clock.
Add `onSelect` to make the labels buttons. To switch between measurements
and steps at the same instant, use [Waterfall](/components/waterfall/#compare-measurements-with-commands).

## Compact

**How far does one step take me?** This controller updates every 20 ms.
It asks the policy for a new action every 200 ms. Try stepping forward
twice. At 0.04 s, select **Next call**. The clock jumps to 0.20 s.

Use `compact` to give the buttons a 24 px height and smaller icons.
`onStep` handles the arrows. A separate `TransportButton` can take you
straight to the next policy call.

## Inspect a tick

Sometimes I just want to see the controller’s response to a push.
**Jump to push** takes me to tick 104. The next tick shows what the
controller did right afterwards.

Use `TransportButton` for each action. Pass the same step function to
`useMediaKeys` and the two arrows. Click inside this example and press
Right. Only the tick counter changes. The player above keeps its time.

**What if Play runs a simulation?** Keep **Replay** and **Run again**
separate. Replay reads saved samples. Run again starts a new trial.
If the solver can only advance, offer **Step** or **Run one cycle**.
A scrubber makes sense when you can restore an earlier state.

## Props

### MediaTransport

| Prop                       | Type                                          | Default              | Description                                                           |
| -------------------------- | --------------------------------------------- | -------------------- | --------------------------------------------------------------------- |
| `playing`                  | `boolean`                                     | —                    | Shows Pause when true.                                                |
| `onTogglePlay`             | `() => void`                                  | —                    | Play / pause.                                                         |
| `onStop` | `() => void` | — | Shows Stop next to Play. Pause the clock and reset your recording or simulation in this handler. |
| `stopLabel` | `string` | `"Stop"` | Accessible name and tooltip for Stop. |
| `onStep`                   | `(direction: -1 \| 1) => void`                | —                    | Step back / forward. Omit to hide the step buttons.                   |
| `onSkip`                   | `(to: "start" \| "end") => void`              | —                    | Jump to the ends. Omit to hide.                                       |
| `stepLabel`                | `string`                                      | `"frame"`            | Unit named in the step tooltips.                                      |
| `playLabel` / `pauseLabel` | `string`                                      | `"Play"` / `"Pause"` | Names for the main button.                                            |
| `compact`                  | `boolean`                                     | `false`              | 24px buttons with smaller icons.                                     |
| `disabled`                 | `boolean`                                     | `false`              | Disables all buttons and seeking.                                     |
| `icons`                    | `Partial<Record<TransportAction, ReactNode>>` | Built-in icons       | Replace any of `start`, `back`, `play`, `pause`, `stop`, `forward` and `end`. |
| `buttonClassName`          | `string`                                      | —                    | Style all buttons. Use `data-transport-action` to target one.         |
| `timeline`                 | `TransportTimeline`                           | —                    | Show elapsed time, duration and an optional slider.                   |

### MediaScrubber

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | Required | Current time in seconds. |
| `duration` | `number` | Required | Length in seconds. Zero or invalid lengths disable seeking. |
| `onSeekCommit` | `(time: number, from: number) => void` | — | Receive one change when a scrub ends or a key changes the time. Use this for a history that omits intermediate positions. |
| `onSeek` | `(time: number) => void` | Required | Receives the requested time in seconds. |
| `onStep` | `(direction: -1 \| 1) => void` | — | Choose the previous or next event with Left or Right. |
| `step` | `number` | `1 / 60` | Time increment for dragging and arrow keys without a step handler. |
| `continuous` | `boolean` | `false` | Allow the pointer to seek between steps. |
| `events` | `readonly number[]` | — | Event times in seconds. Events outside the clip are hidden. |
| `label` | `string` | `"Playback time"` | Accessible name for the slider. |
| `disabled` | `boolean` | `false` | Disables interaction and keeps the time visible. |
| `className` | `string` | — | Styles the outer rail. |

### TimelineMarkers

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `times` | `readonly number[]` | Required | Instants in seconds, measured on the same clock as the track. |
| `start`, `end` | `number` | Required | Left and right edges of the visible time window in seconds. |

### TransportTimeline

| Prop          | Type                       | Default                              | Description                                                         |
| ------------- | -------------------------- | ------------------------------------ | ------------------------------------------------------------------- |
| `currentTime` | `number`                   | Required                             | Elapsed seconds.                                                    |
| `duration`    | `number`                   | Required                             | Total seconds.                                                      |
| `onSeek`      | `(time: number) => void`   | —                                    | Receive the requested time. Omit for read-only timestamps.          |
| `step`        | `number`                   | `0.1`                                | Slider increment in seconds.                                        |
| `formatTime`  | `(time: number) => string` | `mm:ss`, with hours for longer clips | Formats both timestamps and the value read by assistive technology. |
| `seekLabel`   | `string`                   | `"Seek"`                             | Accessible name for the slider or time ruler.                                     |
| `segments` | `readonly TransportSegment[]` | — | Named intervals with `id`, `label`, `start` and optional `end`, `shortLabel`, `title` and `disabled`. |
| `activeSegmentId` | `string \| null` | Follows the time | Choose the active interval, or pass `null` for none. |
| `onSegmentSelect` | `(segment) => void` | Seek if possible | Handle an action. Without this callback or `onSeek`, labels are read-only. |

### TransportButton

| Prop      | Type      | Default | Description                                        |
| --------- | --------- | ------- | -------------------------------------------------- |
| `label`   | `string`  | —       | Give the tooltip and accessible name, including any shortcut. |
| `primary` | `boolean` | `false` | Enlarge the standard button from 30 px to 36 px. |
| `compact` | `boolean` | `false` | Use a 24 px button even when `primary` is set. |
| `active`  | `boolean` | `false` | Accent colour, for toggles.                        |

### useMediaKeys(ref, handlers)

Pass `onTogglePlay`, `onStep` or `onSkip` in `handlers` to enable those
shortcuts inside the player. Inputs, text areas, selects, sliders and resize
handles keep their own keys. With a resize handle focused, **Home** and **End**
resize the panel. Playback stays at the same time. Space activates the focused button.

## Block styling

Set `timeline.blockPalette` to `brand` (default), `outline`, `iris` or `ember`. Use `timeline.renderSegment(segment, state)` to supply a custom label. See the [timeline style guide](/style-guide/timeline-blocks/) for examples.
