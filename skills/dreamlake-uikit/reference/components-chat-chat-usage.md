# ChatUsage

Use ChatUsage between the transcript and composer to show this conversation’s recorded token totals. Select that same line to show or hide the breakdown.

## Use it in a panel

Pass **summary** (a React node) with the recorded totals. Pass optional **children** with the breakdown. The component renders plain text when there are no children. With a breakdown, the summary is a button and starts collapsed. Enter, Space or a tap toggles the details in place. The button exposes `aria-expanded`.

The app supplies the units, partial or unknown status, and any authorized cost details. Omit the component when the source supplies no usage. Give it a conversation-specific React key to reset an open breakdown on a session switch.

[See the assembled chat](/components/chat/#assembled-chat).
