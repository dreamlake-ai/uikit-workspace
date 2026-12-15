# ChatQuestions

Use ChatQuestions for information the agent needs. Use [ChatApproval](/components/chat/chat-approval/) for permission to act.

## Answer related questions

Select anywhere on a baseline row to advance, or type another build and press **Next question**. Select one or more checks, then write a note. Review any numbered step before **Submit answers** sends the group once. This example stays local.

## Retry an unconfirmed answer

Keep an open request available when its answer was not confirmed. The host supplies the public error. After you submit, this local example disables its input while it waits for confirmation and then shows the receipt.

## Read a saved question

Saved history can show the prompt, offered choices and recorded outcome. A pending question in a saved turn describes what was recorded at that point. The list below “Original choices” records the options that were offered. The request schema excludes the person’s answer text and selections. Show an answer in a separate human message only when the source authorizes it. A confirmed outcome such as “Answered” comes from the source. A saved view never attaches a submit callback.

## Shortest example

```tsx
import { ChatQuestions } from "@dreamlake/uikit/chat";

export function SavedQuestion() {
  return <ChatQuestions
    scope={{ sourceId: "review", sessionId: "release", turnId: "pr-24" }}
    questions={[{ request: {
      kind: "input", requestId: "branch", title: "Which branch should I use?",
      status: "answered", input: { kind: "text" }
    } }]}
  />;
}
```

## Props

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `scope` | `ChatQuestionScope` | Required | Identifies the authorized source, session, turn and optional call. Changing scope clears the drafts. |
| `questions` | `readonly ChatQuestionItem[]` | Required | Supplies the questions in source order. An empty list renders nothing. |
| `readOnly` | `boolean` | `true` without a callback | Shows the recorded status and offered choices. Use it for saved history even if the host can also handle live submissions. |
| `disabled` | `boolean` | `false` | Disables all answer controls while keeping the current drafts. Readers can still switch questions. |
| `onSubmitAnswers` | `(answers: readonly { target: ChatQuestionTarget, answer: ChatInputAnswer }[]) => void` | Absent | Collect a complete call in source order. Takes precedence over `onAnswer`. Use only when one host action accepts the entire group. |
| `onAnswer` | `(target: ChatQuestionTarget, answer: ChatInputAnswer) => void` | Absent | Receives an explicit submission. The host checks current permission, sends the answer and updates the request. |
| Section attributes | Native section props except `children` | Optional | Supply an ID, class, ref or accessible label. The section label defaults to “Agent questions”. |

### Identity and answers

| Field | Type | What it does |
| --- | --- | --- |
| `scope.sourceId` | `string` | Identifies the source that produced these records. |
| `scope.sessionId`, `scope.turnId` | `string` | Identify the owning conversation and turn. |
| `scope.callId` | `string?` | Links a group to its tool call. Each grouped question must also name this call. A single question can stand alone. |
| `item.request` | `ChatInformationRequest` | Supplies `kind: "input"`, the original `requestId`, optional `questionId` and `callId`, public `title`, `status` and `input`. |
| `item.tabLabel` | `string?` | Short visible step label, such as “Reports” or “Branch”. Defaults to the full question. The full prompt remains the accessible name and tooltip. |
| `item.busy`, `item.disabled` | `boolean?` | Default to false. Disable this question in individual mode or the entire batch while unavailable. Both preserve the current answer. |
| `item.error` | `string?` | Announces a public error for this question. A still-open request keeps its draft available to retry. |
| `target` | `ChatQuestionTarget` | Contains the original source, session, turn, request ID and any supplied call and question IDs. |
| `answer` | `ChatInputAnswer` | Contains `choiceIds: string[]` and optional authored `text`. Hidden forms cannot submit. |

A group must come from one authorized source, session, turn and call. Keep records from different sources separate before rendering. A different call is excluded. Missing or ambiguous identifiers leave that question readable with no action. Two questions can share a request ID when each has its own explicit question ID.

An input of `{ kind: "text" }` accepts a written answer. An input of `{ kind: "choice", choices: [{ id, label, description? }] }` accepts one suggested answer. The optional `description` explains a choice and stays out of the submitted answer. Set `multiple: true` to accept several options and `allowText: true` to accept another answer. An empty answer cannot submit. The source may allow an answer while `pending` or `continued`. The `answered`, `expired`, `cancelled`, `failed` and `unknown` states show the receipt.

Conversation tabs switch sessions. Within a question, use Left and Right on the numbered steps. Tab into a question and use Space to choose. Enter adds a line in a text field. The next step receives focus as you advance.

For independent requests use `onAnswer`. Advance after the host confirms `answered`, keeping an unconfirmed answer available for retry. For a single decision covering related inputs, use `onSubmitAnswers` and mark the group busy during submission. A missing link, unavailable question or closed request blocks a partial submission. Changing the call or its questions clears the batch. The Built-in Agent currently has no generic question submission endpoint.
