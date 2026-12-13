# ChatResource

Show a file, Memo or report that belongs to the conversation. Expose an open action only when the reader can use it.

## Using the component

The label and optional description keep context near the answer. In the example, selecting the report reveals an already available result. The app checks access before reading a remote resource.

Press Escape from an open local preview or its resource row to close the preview and return focus to the row.

## Props

title names the resource. description and icon give it context. Optional children carry the permitted preview. Add `collapsible` to open and close it with the same row. This local preview starts closed. Without this option, children remain visible.

Optional kind and thumbnail identify the resource. A safe href can link to an HTTP, HTTPS or relative destination. target and rel apply to the link. A blocked destination stays a static row. Use onOpen for an authorized in-panel preview.

[See it in the assembled chat.](/components/chat/#assembled-chat)
