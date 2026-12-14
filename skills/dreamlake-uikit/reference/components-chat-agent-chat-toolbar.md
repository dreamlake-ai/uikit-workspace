# AgentChatToolbar

Use AgentChatToolbar in the composer to show which namespace supplies resources and which controls the reader can use.

Open Permissions to choose **Read only** or **Full access**. The local example changes the checked setting. The Built-in Agent applies the host’s permission policy to the next message. The namespace chip continues to name the resources available to this conversation.

## When controls are hidden or unavailable

In the compact landing composer, **Composer options** shows or hides the capability group. The quote and connection status stay visible. This offline example keeps permission and voice controls disabled when you open the group.

## Short example

```tsx
import { AgentChatToolbar, ChatComposer } from '@dreamlake/uikit'

export function ScopedDraft() {
  return <ChatComposer value="" toolbar={<AgentChatToolbar namespace="release" />} />
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `beforeNamespace` | `ReactNode` | Empty | Show a quote or a notice while the namespace changes. |
| `namespace` | `string \| null` | Empty | Show a status chip such as “Resources · release”. Omit it when the namespace is unknown. |
| `status` | `ReactNode` | Empty | Show the current run or connection status after the namespace. |
| `controlsId` | `string` | Unset | Connect an external toggle to the capability group with `aria-controls`. |
| `hideControls` | `boolean` | `false` | Hide the capability group while keeping the namespace and notices visible. |
| `children` | `ReactNode` | Empty | Supply authorized controls in their product order, such as commands, instructions, permissions and microphone. |

Pass the toolbar to `ChatComposer.toolbar`. Controls wrap with a 6 px gap. Use `agentChatToolbarButtonClass(active?: boolean)` for a 24 × 20 px icon button or the `triggerClassName` of a compact choice. Give each button an accessible name. Pass `true` for an active toggle. Permission options share the same neutral hover motion as other Chat lists. The toolbar leaves each control's keyboard shortcuts to that control.

[See the toolbar in the assembled chat.](/components/chat/#assembled-chat)
