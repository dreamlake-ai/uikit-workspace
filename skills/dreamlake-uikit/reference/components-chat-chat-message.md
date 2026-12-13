# ChatMessage

Use ChatMessage to show one author’s message. Keep the original author when you display a saved reply.

## Render a reply

Supply the authorized message as `source` to render its Markdown and enable Copy. Copy writes the original source, including lists and DreamLake directive syntax. The button announces success or failure. Optional `onCopyText(text)` replaces the browser clipboard. When a host supplies its own permitted renderer as children, the copy action still uses the original source.

Set `sender`, `timestamp`, `dateTime` and `status` from the actual record. The sender and Copy stay together at the lower right. Showing the timestamp leaves both controls in place. Leave an unknown name or time absent. A long plain user request can expand from its folded bubble. The resource and detail controls in rich content remain reachable.

## Show a rich user request

Supply children to display a block from your own application. This local example lays out two reports in the space the message provides. Copy still uses Morgan’s original request.

## Props and actions

The required `role` is user, assistant, system or tool. `label` names the article for accessibility and supports existing callers. Children supply an optional body override. `appearance` accepts plain or conversation. A supplied source uses the conversation appearance by default. Attachments sit above the user bubble. The optional `actions` slot holds extra controls, and standard article props include id, ref and className.

`onReply`, `onSpeak`, `onFork` and `onRewind` offer host-owned actions. `speaking` reflects the current speech state. The live host controls availability and checks access. Set `readOnly` for an archived conversation. Copying authorized text remains a local reading action.

[See the rich reply and its recovery in the assembled chat.](/components/chat/#rich-reply-and-recovery)

The default **format** is `text` for a user message and `markdown` for other roles. A person can type `**bold**` literally in a question. Set `format="markdown"` when the host knows a message contains formatted content. Copy keeps the original source in either format. A short plain-text bubble fits its text. A Markdown or custom element body gets the available bubble width so tables, columns and resource previews can lay out their contents. A long plain-text request folds at 240 pixels and fades at the bottom. The fold follows the text when the panel width or font size changes. Select Show all below the text to open it. A request with interactive content stays open so its controls remain reachable.
