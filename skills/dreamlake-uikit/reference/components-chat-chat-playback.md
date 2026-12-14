# ChatPlayback

Use ChatPlayback in a message’s action row to read a reply aloud. Play, pause, stop and adjust settings while the message stays visible. This example uses local playback state.

The example starts with a paused reply. Open the speaker button to adjust volume without changing the message height. The slider floats above the speaker when space permits. It moves to fit narrow panels. The controls in this example use local state and produce no audio.

## When speech is pending or unavailable

The first reply is preparing audio. The second is waiting for another paragraph. The third keeps its text visible after a speech error. Choose **Retry options** to restore the local voice list. The speech error and voice catalog have separate states.

## Short example

```tsx
import { ChatPlayback } from '@dreamlake/uikit'

export function ReplyAudio({play, stop}: {play: () => void, stop: () => void}) {
  return <ChatPlayback status="idle" onPlay={play} onStop={stop} />
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `status` | `'idle' \| 'loading' \| 'waiting' \| 'playing' \| 'paused' \| 'error'` | Required | Show the supplied playback state. Loading and waiting have distinct announcements. |
| `onPlay` | `() => void` | Required | Request audio for this reply. The host owns speech and the authorized source text. |
| `onStop` | `() => void` | Required | Stop the active stream. |
| `onPause` | `() => void` | Optional | Show Pause while playing when the host supports it. |
| `onResume` | `() => void` | `onPlay` | Resume paused audio. |
| `speed` | `number` | Omitted | Show the current speed when the host supplies a cycle action. |
| `onCycleSpeed` | `() => void` | Optional | Move to the next supported rate. |
| `volume` | `number` | Omitted | Set the current volume from 0 to 1. |
| `onVolumeChange` | `(volume: number) => void` | Optional | Show a slider with a 0.05 step and report the selected volume. |
| `model` | `ChatComposerChoiceProps` | Empty | Offer supported speech models. |
| `voice` | `ChatComposerChoiceProps` | Empty | Offer supported voices. |
| `error` | `string` | Empty | Announce a playback error. |
| `optionsError` | `string` | Empty | Announce an error loading the catalog. |
| `onRetryOptions` | `() => void` | Optional | Ask the host to load the catalog again. |
| `open` | `boolean` | Starts closed | Control whether the playback settings are visible. |
| `onOpenChange` | `(open: boolean) => void` | Optional | Receive requests to show or hide settings. |
| `disabled` | `boolean` | `false` | Lock all playback controls. |
| `renderTrigger` | `(trigger: ReactElement) => ReactNode` | Show here | Place the speech button in the existing reply footer. Settings stay with the reply. |

Use `ChatMessage.actions` for the reply controls. Enter or Space requests playback. Arrow keys adjust the focused volume slider. Escape closes the volume menu and returns focus to its speaker. Pressing outside also closes the menu. In a standalone reply, the volume control stays in the reply’s local surface. Escape in the playback settings stops active audio, closes the settings and returns focus to the reply. The Stop button ends audio while keeping the settings available.

[See the reply footer in the assembled chat.](/components/chat/#assembled-chat)
