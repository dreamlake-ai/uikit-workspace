# ChatQuote

Use ChatQuote when a user brings selected lines into a conversation. Select the title to read the local excerpt, or remove the quote and keep the draft.

## Bind the source

The source document, its revision, selected text and offsets belong to the host. Give this component the visible title and the two inclusive, one-based line numbers. It shows a single line as L8 and a range as L8–10. Missing or invalid positions leave the title visible.

## Props and keyboard

**title** is required. **lines** is an optional readonly pair of numbers. **onOpen()** returns selection to the host, which checks access and can navigate back to the original revision. **onRemove()** removes the reference from the draft. Each supplied callback adds its own keyboard button. The quoted Memo and its line range sit in the draft as a single chip. Pointer activation keeps the editor focused. Set **readOnly** to show a saved quote without either action. Its default is false. Optional span props, including className, pass through.

[See the composer in the assembled chat.](/components/chat/#assembled-chat)
