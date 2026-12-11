# ChatEmpty

Give a new conversation a useful starting point. A short opening question and optional prompts can help the reader draft their first message.

## Using the component

Select the example prompt to place its text in the local draft. The host decides what selecting a prompt does. Only show prompts the reader can use.

## Props

title and description supply the empty-state copy. Each optional prompt has id, label and an optional icon. onPrompt returns the selection to the host. The component fits in the conversation area above ChatComposer.

title, description, prompts and children are optional. prompts defaults to an empty array. The host receives the prompt ID. Without onPrompt, the displayed suggestions are disabled.

[See it in the assembled chat.](/components/chat/#assembled-chat)
