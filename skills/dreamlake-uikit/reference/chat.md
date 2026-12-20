# Chat

Build a conversation with `@dreamlake/uikit/chat`. Start with [the panel](#assembled-chat), [step through one response](#follow-one-stream) or [choose a component](#find-a-component).

## Assembled chat

Open **Read integration report** to see why PR #42 is blocked. Draft a follow-up, switch to **Release notes** and return. Each tab keeps its own text. Sends stay local.

## Follow one stream

Press **Play** to follow a merge review, or use **Next event** to inspect each update. Expand the request body or an SSE event for the exact JSON in this local example. At the end, **Merged view data** shows the two tool records and the single reply. Identity and page fields are shortened.

Keep one `ChatActivity` for the turn. The open group shows the shared summary once, with each tool result available separately. Collapse it after event 2 and step through the calls. The same heading updates as the reply grows alongside it. The host parses SSE, checks scope and merges each call by ID. UIKit receives the resulting rows. A tool between text fragments starts a new reply segment. The example keeps all three fragments together because they arrive after the last tool.

## Find a component

| What you have | Component | What the reader can do |
| --- | --- | --- |
| Conversation | <a href="/chat/chat-panel/">ChatPanel</a> | Read the current conversation, open history or scroll through the loaded records. |
| Human message | <a href="/chat/chat-bubble/">ChatBubble</a> | Read the right-aligned request and copy its original text. |
| Agent reply or published result | <a href="/chat/chat-reply/">ChatReply</a> | Read Markdown, inspect a result, copy the reply or use an allowed action. |
| Referenced document | <a href="/chat/chat-resource/">ChatResource</a> | Open the document or use a separate row action; long titles wrap above quiet metadata. |
| Released summary | <a href="/chat/chat-think/">ChatThink</a> | Read the shared summary in compact paragraphs and see when text was withheld or cut short. |
| Tool calls | <a href="/chat/chat-tool-calls/">ChatToolCalls</a> | Open each call to inspect the available input, latency and result. |
| Built-in Agent turn or delegated tasks | <a href="/chat/chat-activity/">ChatActivity</a> | Group a turn under one heading or trace a retry to its parent on a single line with a status icon. |
| Suggested prompt | <a href="/chat/chat-prompts/">ChatPrompts</a> | Choose a starter or a follow-up question. |
| Draft or running turn | <a href="/chat/chat-composer/">ChatComposer</a> | Edit, insert a resource, choose a model and its effort level, set access, send or stop. |
| Information request | <a href="/chat/chat-questions/">ChatQuestions</a> | Collect answers from one call or confirm individual requests. |
| Permission request | <a href="/chat/chat-approval/">ChatApproval</a> | Review the proposed action and record an authorized decision. |

[Read the source mapping and its limits.](/chat/chat-sources/)

## Parallel work and a retry

Fold the tree into one line to follow the current task. Open a tool in its parent branch. The failure and the replacement attempt keep separate receipts.

## Ask for information or permission

Questions can share numbered steps when the source identifies a common call. A separate approval asks for authority to open one trace. Selecting a question keeps the other draft in place.

## Saved history

Read the saved investigation from the first timeout to the passing rerun. Scroll inside the panel to see how the cookie fix changed the result. The transcript renders nearby rows from the loaded history.
