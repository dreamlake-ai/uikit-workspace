# ChatTranscript

Give a conversation an accessible name. Place its ordered messages or existing virtual list inside the log.

## Using the component

The transcript uses a log landmark and turns off automatic live announcements. The app can announce a completed answer or a status separately. The transcript does not add a scroll container. Use the panel as the scroll owner or give scrolling to an existing virtual list.

## Props

The optional label defaults to Conversation. Children supply the ordered content, empty state, error or virtual list. Standard div props pass through, including id, ref, className and onScroll.

[See it in the assembled chat.](/components/chat/#assembled-chat)
