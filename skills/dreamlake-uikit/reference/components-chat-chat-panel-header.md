# ChatPanelHeader

Use the panel header for the current conversation title or a row of open tabs. Keep its actions accessible while the conversation scrolls.

A fresh Built-in Agent conversation has a plain title. The app shows document tabs after the first user message, when it opens a saved conversation or when two conversations are open. Close either tab in the example. Closing the last tab restores the plain title.

## Short example

```tsx
import { ChatPanelHeader } from '@dreamlake/uikit'

export function NewConversationHeader() {
  return <ChatPanelHeader title="New conversation" />
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `ReactNode` | Empty | Plain title for the fresh conversation. Long titles truncate. |
| `titleAction` | `ReactNode` | Empty | Optional action beside the plain title. The app uses this for closing a draft. |
| `tabs` | `TabRowProps` | Plain title | Pass `tabs`, `value` and `onValueChange`. Each tab can have a `title`, `labelContent` and `closable`. Handle a close with `onClose(value)`. |
| `leading` | `ReactNode` | Empty | History and New conversation, when those actions are available. |
| `actions` | `ReactNode` | Empty | Share, dock or close according to the current surface and the reader’s access. |
| `children` | `ReactNode` | Uses tabs, then title | Supply a custom center when the host owns the complete heading. |
| Native header props | `ComponentProps<"header">` except `title` | Accessible name “Conversation controls” | Set the toolbar’s name, visibility, drag handlers or keyboard controls for the current window. |

The tab row starts flush with the header. A tab is at least 72 px wide and 32 px high, with a preferred width of 160 px. Arrow keys move between tabs. When an action removes the focused tab, the host can return focus to the remaining tab or the composer. Icons need accessible names.

[See the assembled chat.](/components/chat/#assembled-chat)
