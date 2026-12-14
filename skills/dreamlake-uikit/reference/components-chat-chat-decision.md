# ChatDecision

Use ChatDecision when a person must approve or deny an action. Show the scope they are deciding and update the receipt after the host confirms the result.

The first example changes local state. The second shows a saved request whose outcome is unknown. Place each decision in its originating turn.

## Smallest saved example

```tsx
import { ChatDecision } from "@dreamlake/uikit";

export function SavedRequest() {
  return <ChatDecision readOnly request={{
    kind: "approval", requestId: "review-1", title: "Allow read access to Release?",
    status: "pending",
  }} />;
}
```

A saved pending approval shows its last recorded status. When the button you are using becomes unavailable, focus moves to the status for that request.

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `request` | `ChatApprovalRequest` | Optional | Supplies `kind: "approval"`, `requestId`, `title`, `status` and optional `callId`. Use it in place of separate title and status props. |
| `title` | `string` | Required without `request` | Names the action the reader is deciding. |
| `status` | `ChatDecisionStatus` | `"pending"` | Sets the recorded state when using a separate title. |
| `description` | `string` | Absent | Explains the proposed scope. |
| `statusLabel` | `string` | Status-specific label | Shows the host's exact public status. |
| `error` | `string` | Absent | Announces a submission error alongside the last confirmed status. |
| `children` | `ReactNode` | Absent | Adds authorized details after the description. |
| `onAllow` | `() => void` | Absent | Runs the live host’s positive action when the person chooses it. |
| `onDeny` | `() => void` | Absent | Runs the live host’s negative action when the person chooses it. |
| `allowLabel` | `string` | `"Allow"` | Names the positive button. |
| `denyLabel` | `string` | `"Deny"` | Names the negative button. |
| `allowDisabled` | `boolean` | `false` | Disables only the positive action, such as when a project requires an administrator. |
| `denyDisabled` | `boolean` | `false` | Disables only the negative action. |
| `disabled` | `boolean` | `false` | Disables both buttons. |
| `busy` | `boolean` | `false` | Disables both buttons and exposes the busy state while the host submits. |
| `readOnly` | `boolean` | `false` | Hides decision buttons, including when replaying a saved record. |
| Section attributes | Native section props | Optional | Supply a class, ID, ref or other standard attribute. The title provides the accessible name. |

Only `pending` can offer decision buttons. A positive receipt can be `allowed` or `allowed-once`. The latter grants only the identified action. Other recorded states are `denied`, `expired`, `cancelled`, `failed`, `unavailable` and `unknown`. A tool completing does not establish any of these decisions. Tab to an available button and press Enter or Space to choose it.

[See the assembled chat.](/components/chat/#assembled-chat) [Ask for missing information.](/components/chat/chat-input-request/)

## Approve one action and read earlier decisions

Choose **Allow once** or **Deny**. The buttons stay disabled until the local example confirms your choice. The two saved receipts below it show which trace was allowed and which request expired.
