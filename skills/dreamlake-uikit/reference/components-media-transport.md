# Media Transport

Media Transport lets you play, pause and step through a recording or a
simulation. You can start with a single play button and add controls as
the player needs them.

## Player

Pass `timeline` to show elapsed time and duration. Add `timeline.onSeek` to
put a slider between the timestamps. The example uses tenths of a second
and replaces the four navigation icons. The buttons keep their accessible
names and tooltips.

`useMediaKeys` listens for Space, ← / → and Home / End inside one player.
When the slider has focus, the arrows adjust the time by `timeline.step`
and Home / End seek to the first or last frame.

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
| `seekLabel`   | `string`                   | `"Seek"`                             | Accessible name for the slider.                                     |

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
