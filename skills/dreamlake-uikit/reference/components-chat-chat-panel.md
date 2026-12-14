# ChatPanel

Use ChatPanel to keep a conversation, its controls and its draft in one bounded area. Give the panel a height or a flex parent with room to scroll.

## Start a new conversation

## Browse history with a draft

Open history with the clock button. The draft stays visible and disabled. Select the saved row or press Escape to return to the same draft.

## Smallest example

```tsx
import { ChatPanel } from "@dreamlake/uikit";

export function SavedPanel() {
  return <ChatPanel className="h-48" appearance="embedded">No saved messages.</ChatPanel>;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `header` | `ReactNode` | None | Persistent controls above the conversation and history. |
| `children` | `ReactNode` | None | Conversation content, usually ChatTranscript. |
| `notice` | `ReactNode` | None | A short status between the transcript and composer. |
| `composer` | `ReactNode` | None | An editor or read-only footer. |
| `composerInHistory` | `boolean` | `false` | Keep the disabled composer visible in history. |
| `history` | `ReactNode` | None | History content. A missing slot leaves the conversation visible. |
| `view` | `"conversation" \| "history"` | `"conversation"` | The host chooses which view to show. |
| `scrollOwner` | `"panel" \| "content"` | `"panel"` | Use content when a transcript or virtual list owns scrolling. |
| `sessionKey` | `string` | Unset | Reset the panel-owned viewport when the conversation changes. |
| `followOutput` | `boolean` | `true` | Follow new content while the reader is at the bottom of a panel-owned viewport. |
| `bottomThreshold` | `number` | 48 CSS px | Distance from the bottom that resumes following. |
| `scrollRef` | `Ref<HTMLDivElement>` | Unset | Receive the body element. With content ownership the inner list has its own ref. |
| `onBodyScroll` | `UIEventHandler<HTMLDivElement>` | Unset | Observe scrolling on the body itself. |
| `appearance` | `"window" \| "embedded"` | `"window"` | Use a rounded window or fit an existing product panel. |

Standard React `section` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The default accessible name is “Agent chat”. Set `aria-label` for another name.

## Interaction

The header and composer stay outside the scroll area. History keeps the conversation mounted and inert. When opened from a focused header control, history focuses the current enabled row or its first enabled button. Returning can restore focus to the header. [Viewport and scrolling](/components/chat/chat-viewport/)

## Map data to the panel

**Recorded data.** A host can use the selected session’s ID as `sessionKey` and put its authorized turns in `children`. The panel never reads message or activity records itself.

**Host and local state.** The Built-in Agent gives its transcript scroll ownership and switches views when the user opens Sessions. Window position, history selection, draft, permission and paging remain with the host.

[See the assembled chat.](/components/chat/#assembled-chat)
