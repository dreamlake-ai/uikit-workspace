# Media Transport

Media Transport lets you play, pause and step through a recording or a
simulation. You can start with a single play button and add controls as
the player needs them.

## Player

Pass `timeline` to show the elapsed time and duration. Add `onSeek` to
let people move through the recording. With named steps, the controls sit
above a single time ruler. Without steps, a slider sits between the times.

The example uses tenths of a second and custom start and end icons.
Focus the ruler and use ← or → to step. Home and End jump to the
endpoints. Press Space to play or pause.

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

Use `compact` for a toolbar. It reduces the play button from 36px to
30px to match the other buttons. You can add a `TransportButton` with
its own tooltip and action.

## Props

### MediaTransport

| Prop                       | Type                                          | Default              | Description                                                           |
| -------------------------- | --------------------------------------------- | -------------------- | --------------------------------------------------------------------- |
| `playing`                  | `boolean`                                     | —                    | Shows Pause when true.                                                |
| `onTogglePlay`             | `() => void`                                  | —                    | Play / pause.                                                         |
| `onStep`                   | `(direction: -1 \| 1) => void`                | —                    | Step back / forward. Omit to hide the step buttons.                   |
| `onSkip`                   | `(to: "start" \| "end") => void`              | —                    | Jump to the ends. Omit to hide.                                       |
| `stepLabel`                | `string`                                      | `"frame"`            | Unit named in the step tooltips.                                      |
| `playLabel` / `pauseLabel` | `string`                                      | `"Play"` / `"Pause"` | Names for the main button.                                            |
| `compact`                  | `boolean`                                     | `false`              | 30px play button instead of 36px.                                     |
| `disabled`                 | `boolean`                                     | `false`              | Disables all buttons and seeking.                                     |
| `icons`                    | `Partial<Record<TransportAction, ReactNode>>` | Built-in icons       | Replace any of `start`, `back`, `play`, `pause`, `forward` and `end`. |
| `buttonClassName`          | `string`                                      | —                    | Style all buttons. Use `data-transport-action` to target one.         |
| `timeline`                 | `TransportTimeline`                           | —                    | Show elapsed time, duration and an optional slider.                   |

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
| `label`   | `string`  | —       | Tooltip and accessible name; include the shortcut. |
| `primary` | `boolean` | `false` | 36px instead of 30px.                              |
| `active`  | `boolean` | `false` | Accent colour, for toggles.                        |

### useMediaKeys(ref, handlers)

`handlers` takes `onTogglePlay`, `onStep` and `onSkip`; each key is only
handled when its handler is given. Keys are ignored while typing in an input,
textarea or slider, and Space on a focused button is left to the button.
