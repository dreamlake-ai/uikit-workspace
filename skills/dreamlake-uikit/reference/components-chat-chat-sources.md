# Chat sources

Use `readChatSource` to show one authorized turn in UIKit. Select `dshSource` when the record came through DeepSeek Harness (DSH), including when DSH ran Claude or Codex. Select a direct log plugin only when your app received that vendor's own log.

## Show a DSH tool call

The host assigns a source ID to this import and binds it to a session and turn. A tool call and its result share a call ID. The example reads the original sequence even though the result arrived first. It renders one completed **read_report** row.

```tsx
import { ToolCall } from '@dreamlake/uikit'
import { dshSource, readChatSource } from '@dreamlake/uikit/chat-sources'

export function ReportTool() {
  const scope = { sourceId: 'example', sessionId: 'review', turnId: '1' }
  const call = {
    type: 'tool/call', seq: 4,
    data: { turn: 1, step: 1, callId: 'report', name: 'read_report', arguments: '{}' },
  }
  const result = {
    type: 'tool/result', seq: 5,
    data: {
      turn: 1, step: 1,
      message: {
        id: 'result-1', role: 'tool', source: { kind: 'tool', callId: 'report' },
        toolCallId: 'report', content: [], isError: false,
      },
    },
  }
  const records = [result, call].map(value => ({ ...scope, seq: value.seq, value }))
  const { activities } = readChatSource(dshSource, scope, records)
  return <>{activities.map(item => <ToolCall key={item.id} item={item} />)}</>
}
```

The same row can go in an activity timeline. The Chat page has working examples for a native tool and for separate direct logs. [Native tool example](/components/chat/#one-tool-call-two-updates) · [Direct log examples](/components/chat/#source-plugins-and-threads)

## Choose a reader

| Export | Accepted input | Display and limits |
| --- | --- | --- |
| `dshSource` | Materialized DSH session events with their original `seq`. The host handles storage versions, packed JSONL and session authorization. | Shows human user text, assembled model replies and tool status. Matches results by call ID. Distinguishes cancellation, interruption and unknown outcomes. Skips runtime context, partial attempts, embedded model streams, arguments and result payloads. A session header alone cannot prove a subagent relationship. |
| `claudeLogSource` | Direct Claude Code transcript rows with matching outer and message roles. A supplied `sessionId` must match the bound session. | Shows text and tool metadata. A tool request stays pending until its result. Skips thinking blocks, tool inputs and outputs, metadata rows and sidechains. |
| `codexLogSource` | Direct Codex rollout `event_msg` rows for user and assistant text, completed message items and command begin/end records. | Shows message text and command status. Command records need matching turn and call IDs. Skips raw response items, commands and console output. Codex CLI JSON output and app-server messages are separate formats. |

Each reader accepts decoded objects. The result contains separate lists of messages and activities in first-seen order within each list. It omits timestamps, mixed message/activity positions, saved approval authority and provider replay state. The host can keep its own richer timeline when it needs those details.

## Scope and custom plugins

Call `readChatSource(plugin, scope, records)`. A `ChatSourceScope` has three required strings. Use `sourceId` for one input stream or imported log, `sessionId` for the authorized conversation and `turnId` for this turn. Each `ChatSourceRecord` adds `seq`, a nonnegative safe integer, and `value`, the decoded input. Use a stable source offset for a direct log that has no native sequence. Bind records without an explicit turn only if the host knows which turn owns them.

The reader checks the scope, sorts by sequence and accepts the first observation at each sequence. Reuse a sequence only for the same immutable observation. Stable item IDs update the original row. Retries with a new call ID produce another row. A final status survives late updates. An unrecognized record can produce no rows.

A `ChatSourcePlugin` has an `id` for its format and a synchronous `read(record)` method. Return an array of `ChatSourceChange` values. A message change supplies `{ type: 'message', message: { id, role, text } }` with role `user` or `assistant`. An activity change supplies `{ type: 'activity', item }`. Use the fields of `ChatActivityItem`. A completion can omit the label to retain the one already shown. Supply a parent ID only when the source identifies it. Plugins run as trusted application code.

## Show a question or an approval

Use the public `ChatRequestView` type when the source identifies a request for information or a decision. A tool call alone supplies no request. Keep the request ID separate from the optional tool call ID. Bind both to the original conversation before supplying a callback.

```tsx
import { ChatDecision, ChatInputRequest, type ChatRequestView } from '@dreamlake/uikit'

export function SavedRequest({ request }: { request: ChatRequestView }) {
  return request.kind === 'input'
    ? <ChatInputRequest request={request} readOnly />
    : <ChatDecision request={request} readOnly />
}
```

| Observation | Display |
| --- | --- |
| A question names its prompt and allowed answers | Choose text, a single choice, or several choices. Offer another text answer only if the source allows it. |
| An authorized live question is pending or continued | Give `ChatInputRequest` the host's `onAnswer` callback. It returns the request ID and a transient response. The host confirms the new status. |
| A pending approval identifies an action and its scope | Give `ChatDecision` the live callbacks the viewer may use. A recorded grant for one use has status `allowed-once`. |
| A request has a final or unknown outcome | Show that status. A saved request can say that its last observation was pending. An ended DreamLake turn with no outcome shows an unknown status. Neither view offers a response. |
| The prompt was withdrawn or the record lacks a stable ID | Omit the request. Do not recover its text from previous activity. |

These are component inputs. The three source readers above return messages and activities. A host with a separate question or approval source supplies the request view itself. See the [inline example with both requests](/components/chat/#ask-for-information-or-permission).

## Access and persistence

Authorize and redact input in the host before calling a reader. The source plugin consumes ordinary data. UIKit handles presentation. The host owns transport, account access, archive policy, session recovery and user actions. Keep commands, credentials, private reasoning and live approval handles outside display records. Render saved content with read-only actions.

The UIKit source types describe how to build a display view. Applications can keep ordered records for replay. DreamLake's proposed `ChatRecordV1` belongs to its app and can project to the same `ChatActivityItem`. A Babble room or a Threads landing view can also pass authorized data to Chat components through its own adapter. This package includes the three readers listed above.
