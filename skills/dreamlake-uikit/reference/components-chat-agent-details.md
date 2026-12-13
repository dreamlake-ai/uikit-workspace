# AgentDetails

Use AgentDetails to explain a selected agent or tool beside its conversation.

## Using the component

Use a standalone detail view when the host has already selected a record. Inside ActivityTimeline, the tool row already identifies the call and its status. Only the result and its authorized actions need to appear beneath it.

## Props

item is a required ChatActivityItem. Its plain-text detail appears below the header. Children can supply additional safe content. Set `inline` when the opening row already shows the name and status. Its default is false. When the host supplies onClose(), the reader can close the detail from its heading or press Escape. In onClose, return focus to the control that opened the detail.

[See it in the assembled chat.](/components/chat/#assembled-chat)
