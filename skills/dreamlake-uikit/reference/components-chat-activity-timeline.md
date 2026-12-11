# ActivityTimeline

Group the work for one turn. A running call, a failed result or a pending decision stays visible when the group folds.

## Using the component

Pass items in source order. Reuse the call ID for progress and completion. Use a new ID for a separate attempt. Enter or Space opens its detail in the panel. Close details or press Escape to return to the same row. A background update leaves a closed detail closed.

## Props

items is a readonly array of ChatActivityItem. label replaces the count text. defaultOpen starts false. renderSummary(item) supplies an allowed summary. renderDetail(item) supplies safe detail content. onSelect(item) hands selection to the host. Children follow the ordered rows. A group with only visible rows has a plain heading. Empty input without children renders nothing. Reset the group’s local choices by giving it a new key when the conversation changes.

[See it in the assembled chat.](/components/chat/#assembled-chat)
