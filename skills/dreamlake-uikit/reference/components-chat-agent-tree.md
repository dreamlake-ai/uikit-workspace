# AgentTree

Show who worked on a task. A branch connects an agent to its explicitly recorded parent.

## Using the component

The tree preserves sibling order. A missing parent or a cycle leaves the affected agent at the top level. A name, time or recipient cannot establish a relationship. Give each agent a unique ID in this conversation.

## Props

items is a required readonly array of ChatActivityItem. The tree shows agent records. Optional selectedId marks the selected agent. Optional onSelect(item) turns rows into buttons. Tab reaches each selectable row. Enter or Space selects it. An empty list renders nothing.

[See it in the assembled chat.](/components/chat/#assembled-chat)
