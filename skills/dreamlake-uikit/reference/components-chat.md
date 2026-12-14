# Chat

Start with what the agent reported. A message, tool update, result, question or approval has a different place in the conversation. The host supplies the reader’s permissions and callbacks. The [state guide](#from-a-record-to-a-view) follows those records into the panel, and the [component index](#find-a-component) groups the parts by their job.

## Assembled chat

Open **Read integration report** to see why the check failed. Select the same row to close it. Expand **Worked** to see both recorded calls.

This example uses AgentChatTurn in the same order as the Built-in Agent. The request comes first, followed by recorded work, any files produced, and the answer. The two receipts identify tool calls. The host supplies the authorized unit test report separately. Long plain-text requests fold at 240 px. Widening the panel shows the whole request when it fits. Copy sits beside the sender. Usage sits above the editor, and the workspace stays in its left gutter. The Resources label sits above the row of tools. Window and service actions are disabled in this local example. The examples use local data.

## From a record to a view

Bind each observation to its authorized source, session and turn. Keep a stable ID for the message block, tool attempt or request. Apply updates in the source’s order. The same ID updates the same row. Use a separate ID when the source reports a distinct attempt.

| Record or observation | What can change | What the reader sees |
| --- | --- | --- |
| Message | A delta appends text. A snapshot replaces the block. A final or interrupted block stops receiving text. | ChatTranscript holds the ordered log. ChatMessage renders the author, text and Copy. ChatContent handles Markdown and authorized directives. |
| Tool call | Pending, running, complete, failed, cancelled, interrupted or uncertain. Progress and a result can arrive separately. | ToolCall keeps one row for the attempt. ActivityTimeline keeps active work and problems in view. ChatOutput can show a permitted result and its literal source. |
| Agent | Identity, status, and an explicit parent when reported. Two tools alone do not identify two agents. | AgentTree nests recorded children. AgentDetails shows the selected agent. Missing or cyclic links leave agents at the top level. |
| Public summary or error | A source can publish, truncate or withhold a summary, interrupt a stream, or report an error. | ReasoningBlock shows the released excerpt and availability. A recorded error stays visible in ActivityTimeline. |
| Information request | A named request specifies text or known choices and a recorded outcome. Some sources can explicitly keep a request open for follow-up. | ChatInputRequest displays the question. Its input needs a live answer callback. A stored request shows only recorded facts. |
| Approval request | A pending request can receive an explicit grant, denial, expiry, cancellation or other outcome. | ChatDecision shows the proposed action and confirmed result. Only an authorized live host supplies approval callbacks. A read error can leave a pending request unresolved. |
| Attachment or resource reference | The record identifies the reference. Current access and preview content come from the host. | ChatAttachment, ChatResource or ChatOutput shows what the reader may open. A reference alone never starts a fetch or a tool. |
| Turn end | Complete, failed, cancelled or interrupted. Individual calls keep their own outcomes. | AgentChatTurn keeps the request, recorded activity, result files and available answer together. |

### A tool update in one turn

The source starts tool `report-1` in turn `review`. A later observation in that turn reports a failure for the same attempt. The host validates and orders both observations, then passes this item to ToolCall or ActivityTimeline.

```tsx
import type { ChatActivityItem } from "@dreamlake/uikit";

const report: ChatActivityItem = {
  id: "report-1",
  kind: "tool",
  label: "Read integration report",
  status: "failed",
  detail: "The report expired.",
};
```

A separate retry receives its own ID. If a saved entry contains only a tool-role preview, the host shows an uncertain result. Keep raw arguments, private reasoning and temporary execution output out of display records. The [source guide](/components/chat/chat-sources/) documents the pure source readers. Other hosts can supply authorized view records directly.

### Ask for information or permission

A question asks the user for data. An approval asks whether a particular action may proceed. Each has its own request ID. In this local example, answering one leaves the other pending. Inspect the source to see how the two request kinds select their components.

The host owns authorization, delivery, expiry checks and errors. Draft text and selected choices live in the form until submission. A recorded approval or answer is safe to read in a saved session without an execution callback.

## Chat panel states

### Work in progress

In a managed Session the source can also identify agents and their parents. Here the browser test reader belongs to the web reviewer. The reply is a snapshot of streamed text. Two tools have their own progress, while the failed download and its pending retry stay visible. Follow the indentation from the API or browser reviewer to its tool. Open the failed download to read the error.

## Rich reply and recovery

The first answer contains a Markdown table, a Memo mention, an Artifact, two layout columns and a fenced log. Open **PR #42 test report** for the locally supplied receipt. Select **Source** to see the fields in the public result. Copy the message to get its original authorized Markdown, including its directive syntax. The recorded approval and the later answer show what happened after the first download failed. Playback stays disabled because this example has no audio service.

## Conversation history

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

Choose the record you have, then the component that presents it. Panel and composer controls consume host capabilities and local state.

### Messages and results

| Component | Input | Use |
| --- | --- | --- |
| <a id="agentchatturn" href="/components/chat/agent-chat-turn/">AgentChatTurn</a> | Session and turn group | Present a Built-in Agent request, its work, files and reply |
| <a id="chattranscript" href="/components/chat/chat-transcript/">ChatTranscript</a> | Ordered messages in the conversation | Name the message log |
| <a id="chatmessage" href="/components/chat/chat-message/">ChatMessage</a> | Message role, source and displayable metadata | Show an author's response and attachments |
| <a id="chatcontent" href="/components/chat/chat-content/">ChatContent</a> | Authorized text and directive blocks | Render Markdown and DreamLake resource content |
| <a id="chatattachment" href="/components/chat/chat-attachment/">ChatAttachment</a> | Attachment reference or local draft attachment | Attach a file or context item |
| <a id="chatresource" href="/components/chat/chat-resource/">ChatResource</a> | Authorized resource reference and preview | Open a permitted resource |
| <a id="chatoutput" href="/components/chat/chat-output/">ChatOutput</a> | Shareable result and optional literal source | Compare a tool result with its public source |

### Work and agents

| Component | Input | Use |
| --- | --- | --- |
| <a id="activitytimeline" href="/components/chat/activity-timeline/">ActivityTimeline</a> | Activity items for one turn | Follow work within a turn |
| <a id="toolcall" href="/components/chat/tool-call/">ToolCall</a> | One tool attempt and its status | Inspect a recorded tool result |
| <a id="reasoningblock" href="/components/chat/reasoning-block/">ReasoningBlock</a> | Shareable summary and its availability | Read a shared summary and open its full text |
| <a id="agenttree" href="/components/chat/agent-tree/">AgentTree</a> | Agent identity and recorded parent links | See agent ownership |
| <a id="agentdetails" href="/components/chat/agent-details/">AgentDetails</a> | Selected observation and permitted detail | Inspect a selected record |

### Questions and approvals

| Component | Input | Use |
| --- | --- | --- |
| <a id="chatinputrequest" href="/components/chat/chat-input-request/">ChatInputRequest</a> | Information request, answer mode and confirmed status | Ask for missing information |
| <a id="chatdecision" href="/components/chat/chat-decision/">ChatDecision</a> | Approval request and confirmed outcome | Read or respond to a decision |
| <a id="chatattentionsummary" href="/components/chat/chat-attention-summary/">ChatAttentionSummary</a> | Host aggregation of requests and failures | See work that needs a decision or review |

### Panel and history

| Component | Input | Use |
| --- | --- | --- |
| <a id="chatpanel" href="/components/chat/chat-panel/">ChatPanel</a> | Host placement, view and capability slots | Assemble a window or embedded panel |
| <a id="chatpanelheader" href="/components/chat/chat-panel-header/">ChatPanelHeader</a> | Host title, tabs and window actions | Name a conversation or switch tabs |
| <a id="chatpanelaction" href="/components/chat/chat-panel-action/">ChatPanelAction</a> | A host capability and its availability | Add an accessible panel action |
| <a id="chathistory" href="/components/chat/chat-history/">ChatHistory</a> | Authorized session summaries and host paging | Open recent conversations |
| <a id="chatempty" href="/components/chat/chat-empty/">ChatEmpty</a> | No visible turns and host-supplied prompts | Start with a question or prompt |
| <a id="chatviewport" href="/components/chat/chat-viewport/">ChatViewport</a> | Local reading position and host follow policy | Follow the end of a conversation or keep a reading position |

### Composer and controls

| Component | Input | Use |
| --- | --- | --- |
| <a id="chatcomposer" href="/components/chat/chat-composer/">ChatComposer</a> | Local draft and live host capabilities | Compose a message or view a saved footer |
| <a id="agentchattoolbar" href="/components/chat/agent-chat-toolbar/">AgentChatToolbar</a> | Host namespace, status and available actions | Show the acting namespace and the controls available in this conversation |
| <a id="chatcomposerchoice" href="/components/chat/chat-composer-choice/">ChatComposerChoice</a> | Host-selected setting and allowed choices | Pick an available composer setting |
| <a id="chatcommandlist" href="/components/chat/chat-command-list/">ChatCommandList</a> | Host suggestions and local keyboard selection | Navigate available commands |
| <a id="chatquote" href="/components/chat/chat-quote/">ChatQuote</a> | Selected reference and host return action | Show selected source lines in a draft |
| <a id="chatplayback" href="/components/chat/chat-playback/">ChatPlayback</a> | Host playback state and local audio settings | Play an authorized reply |
| <a id="chatusage" href="/components/chat/chat-usage/">ChatUsage</a> | Usage counters reported by the host | Read usage supplied by the host |

## Existing parts

Chat uses [Collapsible](/components/collapsible/) to open a turn and [Spinner](/components/spinner/) for running work. A narrow guide connects activity rows to their recorded parent. Use [VirtualListFlow](/components/virtual-list-flow/) for a scrollable saved history, [TabRow](/components/tab-row/) for open conversations and [Code Block](/components/code-block/) for permitted output.
