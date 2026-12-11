# Chat

## Assembled chat

Open **Read integration report** to inspect the failure in place. Choose **Back** to return to the same row. The history button switches views inside the panel and preserves the draft.

The header, transcript and inset composer follow the Built-in Agent window. The workspace prefix in the composer stays aligned while the transcript receives updates. Select the Release review attachment to see which records the draft includes. The sender, time and delivery state appear below the user bubble. Copy takes the message source. The conversation and receipts in these examples are local sample data. No model connection or setup is required.

## Chat panel states

### Work in progress

The reply below is a snapshot of a streamed answer. The browser test reader belongs to the web reviewer. Two tools have their own progress, while the failed download and its pending retry stay visible. Select an item to inspect its recorded owner.

## Rich reply and recovery

The first answer contains a Markdown table, a Memo mention, an Artifact, two layout columns and a fenced log. Open **PR #42 test report** for the locally supplied receipt. Select **Source** to see the fields in the public result. Copy the message to get its original authorized Markdown, including its directive syntax. The recorded approval and the later answer show what happened after the first download failed. Playback stays disabled because this example has no audio service.

## Chat panel states

### New conversation

Choose a prompt to place it in the draft. The example has no send service.

### Recent conversations

Select a conversation from Today or Earlier. The header takes you back to the same history list.

### Saved history

This read-only panel starts with 96 build checks. Scroll up and select **Read next saved page**. Four stored checks are added, and your reading position stays put. Return to the bottom and read the final page. The list follows the newly appended checks. The header and composer stay in place. All 104 records are local.

## Activity records

Give every attempt a stable ID within its conversation. Change its status or progress when the same call updates. Give a retry its own ID. The public ChatActivityItem carries id, kind, label and status. It can also carry a public progress string, detail text and an explicit parentId. Keep private arguments and execution output out of those fields.

### One tool call, two updates

A tool begins with the status running. When its source supplies a final result, update that item to complete or failed. A failed row stays available when its group folds. Here the DSH call at sequence 4 starts read_report. A tool result at sequence 5 names the same call ID and completes it. The reader produces one completed row. Open it to inspect the recorded outcome. The call arguments and result payload stay outside the rendered transcript.

### Source plugins and Threads

Import the pure readers from **@dreamlake/uikit/chat-sources**. The host chooses a plugin and binds each input to its authorized source, session and turn. Native DSH events use dshSource, including sessions where DSH ran Claude or Codex. Direct Claude or Codex logs use claudeLogSource or codexLogSource, respectively. A provider name alone cannot select the record format.

The [source interface reference](/components/chat/chat-sources/) lists each supported record format, ownership rule and mapping limit.

The two replies below come from independent local examples of a Claude transcript line and a Codex rollout event. Each import keeps its own conversation and turn.

Threads can compose the same header, messages, activity and composer inside its selected room. The room still owns membership, transport, its draft and any authorized actions. The DSH reader accepts materialized events. A Threads or Babble2 host must supply its own validated binding and safe events before using an adapter.

## What the host supplies

The live Built-in Agent keeps its actual search, permission, voice, quote and resource services. The header receives controls for history, new, share, floating or docking, and close. The window manager owns size and movement. A Threads host owns its room and membership. Select a source plugin using the origin of the input, then supply records already authorized for that room.

The composer keeps the supplied draft, supports multiline input, handles IME composition and offers send, queue or stop when the host provides that capability. The app supplies command results, permitted models, namespaces, voice settings and deferred tasks. The selected quote points to a revision and line range the app can reopen. A review or approval sends a request only in an authorized live host.

The app can give inline tool details its existing search-result formats, permitted execution output, generation receipts or delegated approval. Keep raw tool output, hidden reasoning, terminal connections and effects out of the saved reader. Older records can omit an actor, parent, outcome or result. Show only the known facts.

## Find a component

| Need | Reference |
| --- | --- |
| Assemble a window or embedded panel | <a id="chatpanel" href="/components/chat/chat-panel/">ChatPanel</a> |
| Name a conversation or switch tabs | <a id="chatpanelheader" href="/components/chat/chat-panel-header/">ChatPanelHeader</a> |
| Add an accessible panel action | <a id="chatpanelaction" href="/components/chat/chat-panel-action/">ChatPanelAction</a> |
| Start with a question or prompt | <a id="chatempty" href="/components/chat/chat-empty/">ChatEmpty</a> |
| See work that needs a decision or review | <a id="chatattentionsummary" href="/components/chat/chat-attention-summary/">ChatAttentionSummary</a> |
| Open recent conversations | <a id="chathistory" href="/components/chat/chat-history/">ChatHistory</a> |
| Follow the end of a conversation or keep a reading position | <a id="chatviewport" href="/components/chat/chat-viewport/">ChatViewport</a> |
| Name the message log | <a id="chattranscript" href="/components/chat/chat-transcript/">ChatTranscript</a> |
| Render Markdown and DreamLake resource content | <a id="chatcontent" href="/components/chat/chat-content/">ChatContent</a> |
| Show an author's response and attachments | <a id="chatmessage" href="/components/chat/chat-message/">ChatMessage</a> |
| Follow work within a turn | <a id="activitytimeline" href="/components/chat/activity-timeline/">ActivityTimeline</a> |
| Read a permitted summary | <a id="reasoningblock" href="/components/chat/reasoning-block/">ReasoningBlock</a> |
| Inspect a recorded tool result | <a id="toolcall" href="/components/chat/tool-call/">ToolCall</a> |
| See agent ownership | <a id="agenttree" href="/components/chat/agent-tree/">AgentTree</a> |
| Inspect a selected record | <a id="agentdetails" href="/components/chat/agent-details/">AgentDetails</a> |
| Show selected source lines in a draft | <a id="chatquote" href="/components/chat/chat-quote/">ChatQuote</a> |
| Attach a file or context item | <a id="chatattachment" href="/components/chat/chat-attachment/">ChatAttachment</a> |
| Compare a tool result with its public source | <a id="chatoutput" href="/components/chat/chat-output/">ChatOutput</a> |
| Play an authorized reply | <a id="chatplayback" href="/components/chat/chat-playback/">ChatPlayback</a> |
| Open a permitted resource | <a id="chatresource" href="/components/chat/chat-resource/">ChatResource</a> |
| Read or respond to a decision | <a id="chatdecision" href="/components/chat/chat-decision/">ChatDecision</a> |
| Compose a message or view a saved footer | <a id="chatcomposer" href="/components/chat/chat-composer/">ChatComposer</a> |
| Pick an available composer setting | <a id="chatcomposerchoice" href="/components/chat/chat-composer-choice/">ChatComposerChoice</a> |
| Navigate available commands | <a id="chatcommandlist" href="/components/chat/chat-command-list/">ChatCommandList</a> |
| Read usage supplied by the host | <a id="chatusage" href="/components/chat/chat-usage/">ChatUsage</a> |

## Existing parts

Chat uses [Collapsible](/components/collapsible/) for disclosures, [Spinner](/components/spinner/) for running work and [Tree View](/components/tree-view/) guides for explicit parent links. Use [VirtualListFlow](/components/virtual-list-flow/) for a scrollable saved history, [TabRow](/components/tab-row/) for open conversations and [Code Block](/components/code-block/) for permitted output.
