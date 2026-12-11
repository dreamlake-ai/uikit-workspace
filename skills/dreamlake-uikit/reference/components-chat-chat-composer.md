# ChatComposer

Place a multiline composer at the foot of a conversation. The host owns the draft and chooses which actions are available.

## Using the component

The live host decides when sending or stopping is available. Use a disabled composer in a saved view. Custom controls and attachments must already be cleared for the current reader.

Pass the workspace label or control as `context`. You can pass JSX directly as the rest of the conversation updates. The editor keeps the first line aligned with the label and adjusts the inset when the label changes size. In gutter placement, the inset applies to every line.

## Props

The component also accepts an existing composer as children. readOnly disables the fieldset and makes supplied children inert. The placeholder for a saved composer defaults to Saved conversation · read only. className styles its fieldset.

For the built-in multiline input, pass value and onValueChange. onSend fires on Enter when sending is available. Shift+Enter inserts a newline. Enter during IME composition does not send. canSend defaults to whether the trimmed draft contains text. Override it for an attachment-only message. busy swaps the send control for a stop control when onStop is available. disabled blocks interaction.

The built-in editor grows from 84 to 240 pixels. The host can supply maxLength, status (idle, submitting or streaming) and a sendLabel. The default send label is Send message. onQueue gives the host a separate place for an additional draft during a response. A missing send capability leaves Send disabled. The editor does not contact a model.

Use toolbar for model and permission choices, attachments for approved context chips, context for the text prefix and actions for controls beside send or stop. The context prefix shares the first line and scrolls with it. Keyboard focus on a control in the prefix brings that line back into view. For a workspace button that should stay visible, use `contextPlacement="gutter"`. All draft lines leave room for it. The default is `"first-line"`. The `data-chat-editor-surface`, `data-chat-editor-input` and `data-chat-editor-context` parts identify the rounded field, text area wrapper and prefix. Use beforeInput for host content before the editor. Use menus, overlays and footer for permitted controls within the panel. All slots are optional React nodes. The live placeholder defaults to Write a message…. Omitting both children and value produces the read-only fallback. readOnly and busy default to false.

[See it in the assembled chat.](/components/chat/#assembled-chat)
