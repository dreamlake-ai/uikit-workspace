# ChatPanelAction

Use this compact icon button for a panel or composer action. Give its action a name that works without the icon.

## Using the component

Use the history button to open recent conversations. For unavailable actions, pass disabled or omit them. A disclosure can use aria-expanded and the host can place its result inline.

## Props

label supplies the accessible name. icon supplies the visual. Standard button props pass through, including disabled, onClick and aria-expanded. Enter or Space activates an enabled button.

The defaults are a small action-style button with an accessible label and title. The host supplies the icon and decides when the action is disabled.

[See it in the assembled chat.](/components/chat/#assembled-chat)
