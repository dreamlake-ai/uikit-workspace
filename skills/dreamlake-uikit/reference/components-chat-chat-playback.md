# ChatPlayback

Use ChatPlayback in a message’s action row to read a reply aloud. Play, pause, stop and adjust settings while the message stays visible. This example uses local playback state.

```tsx
import { ChatPlayback } from '@dreamlake/uikit'

export function ReplyAudio({ play, stop }: { play: () => void; stop: () => void }) {
  return <ChatPlayback status="idle" onPlay={play} onStop={stop} />
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `status` | `'idle' \| 'loading' \| 'waiting' \| 'playing' \| 'paused' \| 'error'` | Required | Reflect the playback engine for this reply. Loading and waiting announce different status text. |
| `onPlay`, `onStop` | `() => void` | Required | Start reading the current reply or stop the active stream. The host handles audio and the reply source. |
| `onPause`, `onResume` | `() => void` | Optional | Supply pause when supported. Resume uses `onPlay` when a separate resume callback is absent. |
| `speed`, `onCycleSpeed` | `number`, `() => void` | Optional | Show the current speed and cycle through the host’s rates. |
| `volume`, `onVolumeChange` | `number`, `(volume: number) => void` | Optional | Show an inline volume control from 0 to 1 in steps of 0.05. |
| `model`, `voice` | `ChatComposerChoiceProps` | Optional | Offer permitted speech models and voices with checked options and keyboard navigation. |
| `error`, `optionsError`, `onRetryOptions` | `string`, `string`, `() => void` | Optional | Show playback or catalog errors. Retry asks the host to reload available choices. |
| `renderTrigger` | `(trigger: ReactElement) => ReactNode` | In this component | Place the read button in an existing message footer. The settings stay beside the original message. |
| `open`, `onOpenChange`, `disabled` | `boolean`, `(open: boolean) => void`, `boolean` | Starts closed and enabled | Control the settings panel or let the component manage it. Disabled locks the controls. |

Press Enter or Space on Read reply aloud to open the controls and request playback. Escape closes the current choice or volume control first. Escape in the playback controls stops active audio, closes the controls and returns focus to the message action. The Stop button ends audio while keeping settings available. The Built-in Agent keeps the speech control in the message action group beside Copy and the author. Put ChatPlayback in ChatMessage’s `actions` slot when the host provides a playback engine. [See the assembled chat](/components/chat/#assembled-chat).
