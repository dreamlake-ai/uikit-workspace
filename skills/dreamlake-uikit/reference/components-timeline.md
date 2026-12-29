# Timeline

Use a Timeline to keep a video, a simulation and its readings on the same
frame. Your app owns the clock. The controls tell it when to play, pause
or move to a different frame.

Select **Lift**. The blue line moves to frame 950, halfway from 940 to
960. Drag on the ruler to pick a frame. The line crosses the active phase
and ends at the bottom of the track.

The ruler uses the same monospaced labels as [Waterfall](/components/waterfall/).
The time label widens to fit `formatValue`. At either end of the clip,
a short pointer connects it to the exact frame. Set `min` to the first
source frame and use the same units for `value`, `step` and each segment.

Leave out `segments` for a plain seek bar. To run an action when the reader
selects a step, supply `onSegmentSelect`. You can reuse the segment list
with [Media Transport](/components/media-transport/#name-the-steps).
If you also need to inspect curves, use [Waterfall](/components/waterfall/#compare-measurements-with-commands) with sample times in seconds.

Keyboard focus uses a neutral ring on the timeline controls. Track colors still identify the data.

## Keyboard controls

Press Space to play or pause. Use the arrow keys to step through the clip.
Home and End jump to its first and last frames. Each timeline handles
shortcuts while it has focus. Seeking pauses playback by default.

## Props

| Prop                          | Type                                     | Default        | Description                                    |
| ----------------------------- | ---------------------------------------- | -------------- | ---------------------------------------------- |
| `value` / `onValueChange`     | `number` / `(value: number) => void`     | required       | Shared frame or time state.                    |
| `playing` / `onPlayingChange` | `boolean` / `(playing: boolean) => void` | required       | Shared playback state.                         |
| `min` / `max`                 | `number`                                 | `0` / required | Inclusive playback bounds.                     |
| `step`                        | `number`                                 | `1`            | Frame or time increment.                       |
| `label`                       | `string`                                 | `Timeline`     | Accessible timeline and seek label.            |
| `formatValue`                 | `(value: number) => string`              | `String`       | Visible readout and slider value text.         |
| `pauseOnSeek`                 | `boolean`                                | `true`         | Pause when scrubbing, stepping or jumping.     |
| `segments` | `readonly TransportSegment[]` | — | Name intervals above the slider. Give each one an `id`, `label` and `start`. |
| `activeSegmentId` | `string \| null` | Follows `value` | Highlight a step. Pass `null` for none. |
| `onSegmentSelect` | `(segment) => void` | Seek to the start | Override what happens when the reader selects a step. |
| `disabled`                    | `boolean`                                | `false`        | Disable transport, seek and keyboard controls. |
| `className`                   | `string`                                 | —              | Extra classes on the wrapper.                  |
| `playbackRate` | `number` | `1` | Current speed multiplier. |
| `onPlaybackRateChange` | `(rate: number) => void` | — | Shows the speed menu. Apply the rate to your clock. |
| `playbackRates` | `readonly number[]` | `[0.25, 0.5, 1, 1.5, 2]` | Positive finite speed options. |
| `blockPalette` | `brand`, `outline`, `iris`, `ember` | `brand` | Compare [timeline blocks](/style-guide/timeline-blocks/). |
| `timelinePadding` | CSS length or pixels | 0 | Reserve space after the plot without changing the time range. |
| `renderSegment` | `(segment, { index, active, progress }) => ReactNode` | Segment label | Replace the long label while retaining the accessible name and short label. |
| `userActions` | `UserActions` | — | Show diamonds above the phases. Record events in the same source units as `value`. |
| `actionPlugins` | `UserActionPlugins` | — | Customize marker and metadata content. |

## Inspect user input

Use `createUserActions()` once per player. Pass the store and its optional [render functions](/style-guide/timeline-blocks/#custom-content) to the timeline. Actions with metadata open a popover. Select a time inside it to seek. A single action without details seeks directly.
