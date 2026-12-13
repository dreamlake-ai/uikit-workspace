# ActivityTimeline

Group the work for one turn. A running call, a failed result or a pending decision stays visible when the group folds.

## Using the component

Pass items in source order. Reuse the call ID for progress and completion. Use a new ID for a separate attempt. An explicit parent ID places a tool under its agent. An unlinked item stays at the top level. Use Enter, Space or a tap to open the result directly below its row. Select the row again or press Escape to close it. A background update leaves a closed detail closed.

When a running call completes in a folded group, its row folds away in place. The answer and updated counts appear immediately. Failed calls and pending decisions stay visible. The turn heading uses the Built-in Agent’s amber text when a record needs attention. A focused row stays until focus leaves it. An open detail stays where you opened it. Reduced motion removes the finished row immediately. A saved conversation opens with its completed rows already folded.

## Props

items is a readonly array of ChatActivityItem. label replaces the count text. defaultOpen starts false. renderSummary(item) supplies an allowed summary. renderDetail(item) supplies safe detail content. onSelect(item) hands selection to the host. Children follow the ordered rows. A group with only visible rows has a plain heading. Empty input without children renders nothing. Reset the group’s local choices by giving it a new key when the conversation changes.

[See it in the assembled chat.](/components/chat/#assembled-chat)
