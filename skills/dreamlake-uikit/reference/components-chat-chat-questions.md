# ChatQuestions

Use ChatQuestions when the agent asks for information it needs to continue. Place the questions under the call that asked them. One question opens directly. Related questions from the same call share a compact tab row.

The Built-in Agent uses a faint bordered section for project decisions and compact tabs for conversation switching. ChatQuestions combines those existing treatments for related questions. This multi-question form is a new composition. The current Built-in Agent does not provide a live answer transport for native DSH questions. [Project decision section](https://github.com/dreamlake-ai/dreamlake-ai/blob/495fae5cb03ef603f8b47d1dc169c4fcb9135821/components/agent/ProjectDelegationCard.tsx#L59) · [Built-in conversation tabs](https://github.com/dreamlake-ai/dreamlake-ai/blob/495fae5cb03ef603f8b47d1dc169c4fcb9135821/components/agent/AgentComposer.tsx#L3842)

## Answer related questions

Choose a report or write another answer, then switch to the branch question. Both drafts remain available until you submit them, the corresponding request closes, or you leave its scope. This example confirms each question locally.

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
| `readOnly` | `boolean` | `true` without `onAnswer` | Shows the recorded status and offered choices. Use it for saved history even if the host can also handle live submissions. |
| `disabled` | `boolean` | `false` | Disables all answer controls while keeping the current drafts. Readers can still switch questions. |
| `onAnswer` | `(target: ChatQuestionTarget, answer: ChatInputAnswer) => void` | Absent | Receives an explicit submission. The host checks current permission, sends the answer and updates the request. |
| Section attributes | Native section props except `children` | Optional | Supply an ID, class, ref or accessible label. The section label defaults to “Agent questions”. |

### Identity and answers

| Field | Type | What it does |
| --- | --- | --- |
| `scope.sourceId` | `string` | Identifies the source that produced these records. |
| `scope.sessionId`, `scope.turnId` | `string` | Identify the owning conversation and turn. |
| `scope.callId` | `string?` | Links a group to its tool call. Each grouped question must also name this call. A single question can stand alone. |
| `item.request` | `ChatInformationRequest` | Supplies `kind: "input"`, the original `requestId`, optional `questionId` and `callId`, public `title`, `status` and `input`. |
| `item.tabLabel` | `string?` | Short visible tab text, such as “Reports” or “Branch”. Defaults to the full question. The full prompt remains the accessible name and tooltip. |
| `item.busy`, `item.disabled` | `boolean?` | Default to false. Disable only this question while submitting or unavailable. Both preserve the current answer. |
| `item.error` | `string?` | Announces a public error for this question. A still-open request keeps its draft available to retry. |
| `target` | `ChatQuestionTarget` | Contains the original source, session, turn, request ID and any supplied call and question IDs. |
| `answer` | `ChatInputAnswer` | Contains `choiceIds: string[]` and optional authored `text`. Only the selected open question can submit. |

A group must come from one authorized source, session, turn and call. Keep records from different sources separate before rendering. A different call is excluded. Missing or ambiguous identifiers leave that question readable with no action. Two questions can share a request ID when each has its own explicit question ID.

An input of `{ kind: "text" }` accepts a written answer. An input of `{ kind: "choice", choices: [{ id, label }] }` accepts one suggested answer. Set `multiple: true` to accept several options and `allowText: true` to accept another answer. An empty answer cannot submit. The source may allow an answer while `pending` or `continued`. The `answered`, `expired`, `cancelled`, `failed` and `unknown` states show the receipt.

Tab to the question switcher and use the arrow keys to select a question. Home and End select the first and last tabs. Tab into the answer, use Space to select an option, or write text where offered. Enter adds a line in a text field. Activate **Submit answer** to confirm. If the focused control closes, focus moves to that question’s status.

[See the assembled chat.](/components/chat/#assembled-chat)
