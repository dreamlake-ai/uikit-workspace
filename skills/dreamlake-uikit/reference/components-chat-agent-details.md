# AgentDetails

Use AgentDetails to explain a selected agent or tool beside its conversation.

## Using the component

The status sits beside the name. Place permitted output or a related agent list in the detail area. ActivityTimeline manages selection and returns focus to its row when it closes. A host using AgentDetails directly owns that selection and return.

## Props

item is a required ChatActivityItem. Its plain-text detail appears below the header. Children can supply additional safe content. Pass onClose() to add the Back to activity control.

[See it in the assembled chat.](/components/chat/#assembled-chat)
