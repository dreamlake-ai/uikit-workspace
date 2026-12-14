# ChatApproval

Use ChatApproval when a person must authorize a specific action. Show the proposed scope and only the decisions the live host permits.

Allow one read of the sign-in trace or deny the request. The two saved receipts show a grant and an expired request. The host confirms the next status.

## Smallest example

```tsx
import { ChatApproval } from "@dreamlake/uikit/chat";

<ChatApproval readOnly request={{ kind: "approval", requestId: "trace", title: "Open test trace", status: "pending" }} />
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `request` | `ChatApprovalRequest` | Required | Supplies `kind: "approval"`, `requestId`, `title`, `status` and optional `callId`. |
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

The live host supplies the scope, expiry, current permissions and an explanation for any disabled action. A failed submission preserves the last confirmed state. Saved, unknown and expired requests show their recorded status. Only a live pending approval with an allowed callback offers that action.

[See the assembled chat.](/components/chat/#assembled-chat)
