# ChatInputRequest

Use ChatInputRequest when a source supplies a question the reader can answer. It shows the prompt, its recorded status and the choices the source offered.

This example keeps the answer on this page. In a conversation, place the question in its originating turn. Pass a callback only after the host verifies the current session and permission to respond.

## Continue a question or read its outcome

The first local request can accept a written follow-up after an earlier answer failed to send. The second preserves a failed request in history. Its recorded status provides no authority to submit.

## Smallest saved example

```tsx
import { ChatInputRequest } from "@dreamlake/uikit";

export function SavedRequest() {
  return <ChatInputRequest readOnly request={{
    kind: "input", requestId: "review-1", title: "Which test report should I read?",
    status: "pending", input: { kind: "text" },
  }} />;
}
```

A saved open question shows the last recorded status. It has no answer fields. When the field you are using becomes unavailable, focus moves to the status for that question.

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `request` | `ChatInformationRequest` | Required | Supplies the recorded question, input kind and status. |
| `onAnswer` | `(requestId: string, answer: ChatInputAnswer) => void` | Absent | Receives one explicit submission. The host confirms its outcome and updates the request. |
| `readOnly` | `boolean` | `false` | Shows the prompt and offered choices as text, including in saved history. |
| `disabled` | `boolean` | `false` | Disables the answer controls. |
| `busy` | `boolean` | `false` | Disables controls while the host sends an answer. |
| `error` | `string` | Absent | Announces a public submission error. A pending request keeps the draft available for retry. |
| Section attributes | Native section props | Optional | Supply a class, ID, ref or other standard attribute. The question provides the accessible name. |

## Request fields

| Field | Type | Use |
| --- | --- | --- |
| `kind` | `"input"` | Identifies an information request. |
| `requestId` | `string` | Stable identity in the source conversation and turn. A different ID starts a new draft. When a host changes conversations, key its view by the bound session and turn. |
| `callId` | `string` | Optional original tool call ID. Several questions can belong to one call. |
| `questionId` | `string` | Optional source question ID inside a multi-question call. |
| `title` | `string` | The question the reader sees. |
| `status` | `ChatInputRequestStatus` | `pending` or `continued` can receive a response. The latter means a follow-up answer remains possible. `answered`, `cancelled`, `expired`, `failed` and `unknown` show a receipt. |
| `input` | `{ kind: "text" }` or `{ kind: "choice", choices, multiple?, allowText? }` | Use text for a written reply. Choices have unique string IDs and labels. The optional flags default to false. |

Tab moves through the controls. Arrow keys choose a radio option. Space toggles a checkbox. Enter starts a new line in the text field. Submit answer sends the selected `choiceIds` and any authored `text` to the host. It stays disabled for an empty answer. The record contains public request facts. Drafts and submitted text belong to the live host.

[See the assembled chat.](/components/chat/#assembled-chat) [Compare approval decisions.](/components/chat/chat-decision/)
