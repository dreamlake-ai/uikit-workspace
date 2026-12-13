# ChatHistory

Show recent conversations in groups. Select a row to return to that conversation inside the panel.

## Using the component

The caller supplies readable labels, stable conversation IDs and current status. Group by Today or Earlier when those labels fit the supplied dates. A running row can show progress while a disabled row remains unavailable.

Pass a React node to `group.actions` to place a control beside that group’s heading. For example, put Expand sessions beside Open sessions. Use the top-level `actions` prop for controls that apply to the whole history list.

## Props

groups contains groups with id, label and items. Each item has id and title and can include description, status, running and disabled. selectedId marks the open session with Current and the same quiet fill as the Built-in Agent history list. onSelect returns its selection to the host. onBack returns to the conversation. onLoadMore and loading support paging. error explains a failed load.

label defaults to Sessions. id identifies the region. actions supplies extra header controls. Optional children follow the groups. Set onRetry to offer a retry after error. emptyText belongs to each group. Without onSelect the rows are disabled. While a row has focus, the up and down arrows move through available rows, and Home and End choose the ends. Escape or Back to chat calls onBack.

[See it in the assembled chat.](/components/chat/#assembled-chat)
