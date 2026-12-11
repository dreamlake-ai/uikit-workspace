# ChatViewport

Use ChatViewport between the header and composer to give the conversation one place to scroll. ChatPanel includes it by default. Scroll up to pause following. Scroll back to the bottom to resume.

```tsx
import { ChatViewport, ChatTranscript } from '@dreamlake/uikit'

<ChatViewport sessionKey={sessionId}>
  <ChatTranscript>{messages}</ChatTranscript>
</ChatViewport>
```

## Load older messages

Scroll to a check in the example, then select **Load earlier checks**. Older records appear above your place.

## Choose the scroll owner

The default `followOutput` is true. Set it to false for a static reading view. Change **sessionKey** when the conversation changes. The default **bottomThreshold** is 48 pixels. The element also accepts div props, including **ref**, **onScroll** and **tabIndex**. The viewport uses ordinary browser scrolling and respects wheel, touch, keyboard and scrollbar input. The header and composer are siblings of the viewport.

When a virtual list or transcript already scrolls, use `scrollOwner="content"` on ChatPanel. Import **useChatScroll** with the same options and give its **container** ref to that element. A virtual list can call **onScroll** when its offset changes and **follow** when its range is measured. The hook adjusts the current viewport while the reader follows the end. **pause()** suspends following for an inspection. **preserveAnchor(row)** captures a visible row before prepending history and returns a function to call after the new rows render. A stable **data-chat-anchor** value can identify the row if React replaces its element.

[See the assembled panel](/components/chat/#assembled-chat).

While earlier rows finish measuring, the viewport keeps a focused control visible. Touch, wheel and navigation keys return control of the reading position to the reader.
