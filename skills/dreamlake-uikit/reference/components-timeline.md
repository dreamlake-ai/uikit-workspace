# Timeline

A controlled playback bar that combines Media Transport and Slider. Use it for
synchronized videos, image sequences, simulations or recorded signals. The caller
owns the playback clock, so every view can share exactly one frame value.

Three rounded buttons (start, play/pause, end), a flexible seek track and speed
control share one row. The 12px tall rounded rectangular thumb is 1/2.5 of the
30px button height. Hover shows a horizontal resize cursor; dragging shows a
grabbing hand. The speed popover has a wedge pointing to its trigger. The
formatted frame or time readout sits below. It inherits UIKit theme tokens and never sets
its own theme. Dragging, stepping or jumping pauses playback by default.

Space toggles playback while focus is inside this timeline; arrows step and
Home / End jump to the ends. Each instance owns only its own keyboard events.
The seek thumb has an accessible name and formatted value. Invalid or empty
ranges disable all controls. Playback is controlled; initialize `playing` to
`false` for a paused first frame.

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
| `disabled`                    | `boolean`                                | `false`        | Disable transport, seek and keyboard controls. |
| `className`                   | `string`                                 | —              | Extra classes on the wrapper.                  |

| `playbackRate` | `number` | `1` | Current speed multiplier. |
| `onPlaybackRateChange` | `(rate: number) => void` | — | Shows the speed menu; caller applies rate to its clock. |
| `playbackRates` | `readonly number[]` | `[0.25, 0.5, 1, 1.5, 2]` | Positive finite speed options. |
