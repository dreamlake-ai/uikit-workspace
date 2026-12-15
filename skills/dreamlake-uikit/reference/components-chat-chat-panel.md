# ChatPanel

Use ChatPanel to keep the heading, conversation and draft together. Give it a height or a flex parent with room to scroll. The heading and composer stay in place as the reader moves through the conversation.

## Start a conversation

Choose a prompt to fill the local draft. Send it to see the first message in the panel.

## Read a loaded conversation

Start in **Release checks**. The browser test failed and the draft asks for a cookie comparison. Edit the question or send it locally.

Open **report review** in this panel or **sign-in trace** in a new browser tab. Close a conversation with its × or Delete, then reopen it from history. Switch to **Report review** in the tabs or **Recent conversations**. Each session keeps its draft and messages. Escape closes history and returns focus to its trigger.

### Report review

Build 421 returned to the login page after the callback. Compare its cookie path with build 420 before rerunning the browser check. This is the browser destination when you open the report link in another tab.

## Smallest example

Pass children for a short exchange. Pass an ordered list and a row renderer when a conversation can grow long.

```tsx
import { ChatPanel, ChatReply } from "@dreamlake/uikit/chat";

export function ReportPanel() {
  return (
    <ChatPanel className="h-48" heading={{ title: "Report review" }}>
      <ChatReply sender="Assistant" source="All 18 unit tests passed." />
    </ChatPanel>
  );
}
```

The floating window uses the Built-in Agent’s translucent surface and layered shadow. Reduced transparency uses a solid background. Embedded views use the surrounding app layout.

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `resolveLink` | `ChatLinkResolver` | None | Choose a browser target or a layout action for each validated link. |
| `heading` | `ChatPanelHeaderProps` | None | Set the title or conversation tabs and add available actions. See Heading below. |
| `historyList` | `ChatHistoryProps` | None | Add a Recent conversations button and the session picker. See Recent conversations below. |
| `transcript` | `ChatPanelTranscriptOptions<Item>` | None | Window the supplied rows inside the panel's single scroll area. Takes precedence over children and scrollOwner. |
| `children` | `ReactNode` | None | Short conversation, prompt list or an existing host-managed transcript. |
| `sessionKey` | `string` | Unset | Identify the active conversation. A change resets the window and its follow state. |
| `composer` | `ReactNode` | None | Supply the editor or a read-only footer. The host owns drafts and send capabilities. |
| `composerInHistory` | `boolean` | `false` | Keep the draft visible and disabled in history. Hidden drafts also stay mounted. |
| `notice` | `ReactNode` | None | Show a host-provided status above the composer. |
| `view` | `"conversation" \| "history"` | Locally managed, initially `"conversation"` | Set the current view for a controlled panel. History requires a picker or a history slot. |
| `onViewChange` | `(view: "conversation" \| "history") => void` | Unset | Receive a local request to change views. With a controlled view, update the prop to confirm it. |
| `followOutput` | `boolean` | `true` | Start at the end and follow while the reader stays there. Set false to start at the first record and keep scrolling manual. |
| `bottomThreshold` | `number` | `48` CSS px | Distance from the end where following resumes on scroll. |
| `appearance` | `"window" \| "embedded"` | `"window"` | Choose a rounded chat window or fit the panel into an existing surface. |
| `header` | `ReactNode` | None | Replace the whole heading with an existing host header. Its history trigger belongs to that header. |
| `history` | `ReactNode` | None | Replace the session picker with a host-owned history view. |
| `scrollOwner` | `"panel" \| "content"` | `"panel"` | Use content for an existing child that already owns its scroll element. |
| `scrollRef` | `Ref<HTMLDivElement>` | Unset | Access the panel's scroll element. With content ownership this ref identifies the outer body. |
| `onBodyScroll` | `UIEventHandler<HTMLDivElement>` | Unset | Observe scroll events on the panel body. |

Standard React `section` attributes pass through, including `ref`, `className`, and keyboard or pointer events. The default accessible name is “Agent chat”. Use `aria-label` to name a particular conversation.

### Transcript rows

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `items` | `readonly Item[]` | Required | All loaded rows in reading order, oldest first. Append newly authorized rows to an immutable list. |
| `getKey` | `(item: Item, index: number) => string \| number` | Required | Return a stable, unique key within this session. |
| `renderItem` | `(item: Item, index: number) => ReactNode` | Required | Render one visible row. Use a reply for the assistant or a bubble for the user. |
| `label` | `string` | `"Conversation"` | Name the transcript for keyboard and screen reader users. |
| `estimatedItemHeight` | `number` | `64` CSS px | Estimate the height of rows before the browser measures them. |

The panel uses the same viewport for virtual rows and follow behavior. A reader who scrolls up or focuses a control can inspect it as output arrives. Scrolling back to the end resumes following. A session archive that fetches pages can supply only its loaded rows. Its host owns access, cursors, retries and any fetch action. Mounting rows does not fetch another page.

### Heading

For local tabs call `ChatPanel.useSessions(sessions)` with the initially open conversations. Each has an `id`, `title` and optional `shortTitle`. Spread `panelProps` onto ChatPanel and store drafts by `selectedId`. Use `open(id)` to select or restore a tab. Closing with `close(id)` selects the next tab, then the previous one. Closing the last opens history and clears `selectedId` to an empty string. History and stored messages remain available. A host with its own session store can supply controlled `heading.tabs.onClose` instead.

### Open links in the workspace

The resolver receives `href` and `kind` (`markdown`, `reference` or `resource`). Return `"_blank"` for a new browser tab, `"_self"` for the current document, or a function to open a pane in the host layout. Return `undefined` for the original behavior. Modified and middle clicks retain browser controls. The host still authorizes the destination.

```tsx
<ChatPanel resolveLink={({ href }) =>
  href === "#report-review" ? () => open("report") : "_blank"
}>
  <ChatReply source="Read the [report review](#report-review)." />
</ChatPanel>
```

The heading uses the Built-in Agent's title and tab layout. Add only the controls the reader can use. **Recent conversations** appears first when the panel has a session picker.

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` | `ReactNode` | `"Conversation"` | Short title when there are no tabs. |
| `tabs` | `TabRowProps` | None | Pass labeled tabs, selected value and selection or close callbacks. See the [tab reference](/components/tab-row/). |
| `titleAction` | `ReactNode` | None | Action beside the plain title, such as Close draft. |
| `leading` | `ReactNode` | None | Controls before the title or tabs, following the history button. |
| `actions` | `ReactNode` | None | Host controls after the title, such as share or dock. |
| `children` | `ReactNode` | Tabs or title | Replace the center of the heading. |

The remaining fields are standard React `header` attributes. The default accessible name is “Conversation controls”.

### Recent conversations

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `groups` | `readonly ChatHistoryGroup[]` | Required | Each group has an `id`, visible `label` and ordered `items`. Optional `actions` and `emptyText` appear within the group. |
| `selectedId` | `string` | Unset | Mark the current session. ArrowDown on the history trigger or Enter opens the list and moves focus to the selected enabled row or the first available button. |
| `onSelect` | `(id: string) => void` | Unset | Ask the host to select the session and return to the conversation. Rows without a selection callback are disabled. |
| `onBack` | `() => void` | Unset | Receive the user's Back or Escape action. The panel handles the view change. |
| `onLoadMore` | `() => void` | Unset | Offer an explicit way to fetch more **session titles** from a host that has another page and permits the request. |
| `loading` | `boolean` | `false` | Announce that sessions are loading and disable the paging button. |
| `error` | `string` | Unset | Display a public loading error. |
| `onRetry` | `() => void` | Unset | Offer Retry for that error. |
| `actions` | `ReactNode` | None | Group of host-authorized controls at the top. |
| `children` | `ReactNode` | None | Content below the groups. |
| `id` | `string` | Unset | ID for the picker. |
| `label` | `string` | `"Sessions"` | Accessible name for the picker. |

Each item has a stable `id` and a viewer-readable `title`. Optional `description`, `status`, `running` and `disabled` control the subtitle, state, progress indicator and availability. The picker also accepts standard React section attributes. Up and Down move between enabled rows. Home and End reach the first or last row.

## Record and action boundaries

The host selects the session, validates its records and renders public fields. Header tabs, session selection, available tools, network access and drafts belong to the host. The panel keeps local reading position, follows eligible output and manages the history transition. It preserves the conversation while the picker is open and makes the conversation and draft inert.

[See the assembled chat.](/components/chat/#assembled-chat)
