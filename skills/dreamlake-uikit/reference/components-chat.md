# Chat

Use the record to choose what to show. The same components render a live reply, a tool result or a saved conversation. Import them from `@dreamlake/uikit/chat`.

## Assembled chat

Two reviewers checked PR #42. Open **Read integration report** to see what failed. Open **Source** below the answer to read the unit test receipt. This conversation uses local sample data.

## From a record to a view

The host validates the source, session, turn and record ID before it updates the view. A second observation for a running tool updates the same row. A failed attempt remains available when a retry gets a new ID. A saved request carries its last observed outcome and has no live callback.

## Find a component

| What you have | Component | What the reader can do |
| --- | --- | --- |
| Conversation | <a href="/components/chat/chat-panel/">ChatPanel</a> | Read the current conversation, open history or scroll through the loaded records. |
| Human message | <a href="/components/chat/chat-bubble/">ChatBubble</a> | Read the right-aligned request and copy its original text. |
| Agent reply or published result | <a href="/components/chat/chat-reply/">ChatReply</a> | Read Markdown, inspect a result, copy the reply or use an allowed action. |
| Released summary | <a href="/components/chat/chat-think/">ChatThink</a> | Open the summary the source shared and see when text was withheld or cut short. |
| Observed work | <a href="/components/chat/chat-thought-chain/">ChatThoughtChain</a> | Inspect parallel agents, their tools, failures and separate retry attempts. |
| Suggested prompt | <a href="/components/chat/chat-prompts/">ChatPrompts</a> | Choose a starter or a follow-up question. |
| Draft or running turn | <a href="/components/chat/chat-composer/">ChatComposer</a> | Edit, insert a resource, choose access, send or stop through the host. |
| Information request | <a href="/components/chat/chat-questions/">ChatQuestions</a> | Switch between related questions and answer with choices or text. |
| Permission request | <a href="/components/chat/chat-approval/">ChatApproval</a> | Review the proposed action and record an authorized decision. |

[Read the source mapping and its limits.](/components/chat/chat-sources/)

## Parallel work and a retry

Open a tool in its parent branch. The failure and the replacement attempt keep separate receipts.

## Ask for information or permission

Questions can share a switcher when the source identifies a common call. A separate approval asks for authority to open one trace. Selecting a question keeps the other draft in place.

## Saved history

All 104 build checks are already loaded. Scroll to read earlier records. The panel renders the nearby rows and keeps the header in view. An app that stores older archive pages remotely can fetch those pages in its own history reader.
