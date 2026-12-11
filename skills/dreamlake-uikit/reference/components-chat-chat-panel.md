# ChatPanel

Place an agent conversation in a window or existing app panel. Supply its header, conversation and optional composer.

## Using the component

The header stays above the scroll area and the composer stays below it. Supplying a history view lets the reader switch back without discarding a draft. For a virtual list that already owns scrolling, set scrollOwner to content and give that list the available height.

## Props

header and children supply the panel controls and conversation. Optional composer, notice and history slots hold the footer, a short status and a recent list. view selects conversation or history. appearance selects window or embedded. scrollOwner selects panel or content. scrollRef and onBodyScroll expose the panel’s own scroll element. Standard section attributes name the panel or set its available height.

By default the panel shows the conversation, uses the window appearance and owns its scroll area. The embedded appearance fits an existing card. followOutput defaults to true for the panel-owned viewport. Use sessionKey to reset following when the conversation changes. All slots are optional. Set aria-label to name the region. History stays in the panel. composerInHistory defaults to false. Set it to true to keep the draft visible. The panel disables every editor control, including custom actions, while history is open. Closing it leaves the mounted transcript and composer intact.

[See it in the assembled chat.](/components/chat/#assembled-chat)
