# AgentChatToolbar

Use AgentChatToolbar in the composer to show which namespace supplies resources and which controls the reader can use.

Open the permission button to choose **Read only** or **Full access**. The choice changes only this example. In the app, the host supplies the actions the reader is allowed to take.

## Using the toolbar

Pass the toolbar to `ChatComposer` through its `toolbar` prop. The optional slots appear in this order.

| Prop | Type | What it shows |
| --- | --- | --- |
| `beforeNamespace` | `ReactNode` | A quoted message or a notice while the namespace changes. |
| `namespace` | `string \| null` | A status chip such as “Resources · release”. Omit it when the namespace is unknown. |
| `status` | `ReactNode` | The host's run or connection status. Give a live notice `role="status"`. |
| `children` | `ReactNode` | The conversation's available controls in the “Agent capabilities” group. |

The controls wrap with a 6 px gap. Set `controlsId` to a string when another button needs to reference the group with `aria-controls`. Set `hideControls` to true to hide only that group. It is visible by default. The toolbar adds no keyboard shortcuts. Its buttons and choices handle keyboard input.

Use `agentChatToolbarButtonClass(active?: boolean)` for a 24 × 20 px icon button or the `triggerClassName` of a compact choice. Give each icon button an accessible name. Pass `true` for an active toggle.

[See the toolbar in the assembled chat.](/components/chat/#assembled-chat)
