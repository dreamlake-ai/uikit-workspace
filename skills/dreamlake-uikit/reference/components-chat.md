# Chat

Build a conversation with `@dreamlake/uikit/chat`. Start with [the panel](#assembled-chat), [step through one response](#follow-one-stream) or [choose a component](#find-a-component).

## Assembled chat

Open **Read integration report** to see why PR #42 is blocked. Draft a follow-up, switch to **Release notes** and return. Each tab keeps its own text. Sends stay local.

## Follow one stream

Press **Next event** to read a Built-in Agent response one frame at a time. Watch two calls start, one fail and three text fragments become one answer. Open **Merged view data** after the last frame. This local example shortens the page and identity fields.

The host parses SSE, checks scope and merges each call by ID. UIKit receives the resulting rows. A tool between text fragments starts a new reply segment. The example keeps all three fragments together because they arrive after the last tool.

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
| Information request | <a href="/components/chat/chat-questions/">ChatQuestions</a> | Collect answers from one call or confirm individual requests. |
| Permission request | <a href="/components/chat/chat-approval/">ChatApproval</a> | Review the proposed action and record an authorized decision. |

[Read the source mapping and its limits.](/components/chat/chat-sources/)

## Parallel work and a retry

Open a tool in its parent branch. The failure and the replacement attempt keep separate receipts.

## Ask for information or permission

Questions can share a switcher when the source identifies a common call. A separate approval asks for authority to open one trace. Selecting a question keeps the other draft in place.

## Saved history

All 104 build checks are already loaded. Scroll to read earlier records. The panel renders the nearby rows and keeps the header in view. An app that stores older archive pages remotely can fetch those pages in its own history reader.
