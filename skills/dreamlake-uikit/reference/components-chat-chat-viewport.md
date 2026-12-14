# ChatViewport

Use ChatViewport when a conversation needs one scroll area between its header and composer. Follow the end of a live turn or leave an archive at its reading position.

## Load earlier messages

## Read from the beginning

This saved excerpt disables following. Focus the region and use the arrow keys, or scroll by touch.

## Smallest example

```tsx
import { ChatViewport } from "@dreamlake/uikit";

export function SavedExcerpt() {
  return <ChatViewport className="h-32" sessionKey="build-301" followOutput={false}>Build 301 passed.</ChatViewport>;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `sessionKey` | `string` | Unset | Reset following and scroll bookkeeping when the active session changes. |
| `followOutput` | `boolean` | `true` | Follow the end while the reader is there. |
| `bottomThreshold` | `number` | 48 CSS px | Distance from the bottom within which following can resume. |
| `children` | `ReactNode` | None | Content to scroll. |
| `ref` | `Ref<HTMLDivElement>` | Unset | Ref to the actual scroll element. |
| `onScroll` | `UIEventHandler<HTMLDivElement>` | Unset | Observe ordinary scroll events. |

Standard React `div` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. Set `tabIndex={0}` and a name for an independently keyboard-scrollable region.

### useChatScroll

Pass the same three scroll options to `useChatScroll(options?)` for a virtual list or a custom scroll element. Bind the returned `container` ref to the element that actually scrolls.

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `container` | `RefObject<HTMLDivElement \| null>` | Owned by hook | Attach this ref to the scroll element. |
| `follow` | `() => void` | Returned function | Follow the end after content changes when following is active. |
| `onScroll` | `() => void` | Returned function | Recalculate the reading position after a virtual-list scroll. |
| `pause` | `() => void` | Returned function | Pause following while inspecting a row. |
| `preserveAnchor` | `(row: HTMLElement \| null) => () => void` | Returned function | Capture a visible row before prepending. Call the returned function after rendering. A stable data-chat-anchor identifies a replaced element. |

## Interaction

Scroll up to pause following. Return to the bottom to resume. The hook keeps a focused control visible during measurements. Wheel, touch and navigation keys return scrolling to the reader.

## Map data to the panel

**Recorded data.** Use the actual conversation ID as `sessionKey`. Give rows stable IDs from their records for anchor restoration.

**Local state.** Following, pausing and the reading position belong to this viewer. Saved Sessions use the same hook on the VirtualListFlow scroll element. When a list already scrolls, use `scrollOwner="content"` on ChatPanel.

[See the assembled chat.](/components/chat/#assembled-chat)
