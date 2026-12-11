# ChatDecision

Show a pending request or its recorded decision beside the conversation.

## Using the component

A live host can handle an authorized response. A saved record can display its status without installing an action. Keep the original decision text with its owning turn.

## Props

title names the request. description supplies its context. status describes its state. Optional onAllow and onDeny belong only to an authorized live host.

status defaults to pending. It also accepts allowed, denied, expired, cancelled and unknown. A statusLabel can show the exact host-supplied status. The component shows decision buttons only for a pending, writable request with the relevant callbacks. Pass readOnly for a saved record. Optional children follow the description. allowLabel and denyLabel customize the buttons. allowDisabled and denyDisabled can disable only one action. disabled and busy default to false and prevent action while set.

[See it in the assembled chat.](/components/chat/#assembled-chat)
