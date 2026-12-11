# ChatPanelHeader

Use the panel header for the current conversation title or a row of open tabs. Keep its actions accessible while the conversation scrolls.

## Using the component

Use one title for a single conversation or supply the same controlled TabRow props used by the app. Put history and new-conversation controls before the tabs. Put panel actions at the end. Name icon-only actions.

## Props

title supplies the title. tabs supplies the controlled TabRow props, including tabs, value and onValueChange. leading and actions supply controls beside it. The host owns tabs and decides whether closing or docking is available.

Optional children supply a custom header center. Otherwise tabs take precedence over title. TabRow controls tab selection through value and onValueChange. The default compact tab settings are 72 pixels minimum width, 160 pixels preferred width and 32 pixels minimum height.

[See it in the assembled chat.](/components/chat/#assembled-chat)
