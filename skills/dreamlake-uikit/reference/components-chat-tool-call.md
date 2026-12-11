# ToolCall

Use ToolCall to show one tool attempt. Select its row to read the available result.

## Using the component

The name and status stay visible. Failed tools carry both an icon and a text label. When an item has detail, Enter, Space or a tap expands that text in place. A row without a result or callback remains plain text.

## Props

item is a required ChatActivityItem. Set detail to public text and progress to the source’s latest progress, when available. Optional onSelect(item) gives the host control over selection. Keep the same React key for updates to this call. Give a retry its own key.

[See it in the assembled chat.](/components/chat/#assembled-chat)
