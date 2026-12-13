# AgentTree

Show who worked on a task. A branch connects an agent to its explicitly recorded parent.

## Using the component

Use a standalone tree when the view is about people and their work. ActivityTimeline already groups its tool rows under the recorded agents. The tree preserves sibling order. A missing parent or a cycle leaves the affected agent at the top level. A name, time or recipient cannot establish a relationship. Give each agent a unique ID in this conversation.

## Props

items is a required readonly array of ChatActivityItem. The tree shows agent records. When an agent has detail, its row can open that text in place. Optional renderDetail(item) supplies an authorized result. To control selection in another view, pass selectedId and onSelect(item). Tab reaches each interactive row. Enter or Space activates it. An empty list renders nothing.

[See it in the assembled chat.](/components/chat/#assembled-chat)
