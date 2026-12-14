# ChatComposer

Use ChatComposer for a multiline draft beneath a conversation. Supply the draft and the actions that the user can perform.

## Write a message or choose a command

Place the caret after `:memo`, select a Memo and try **Preview**. Send the formatted draft locally. In an empty input type `/` and choose `/review` or `/tests`. The host fills the draft. You decide when to send.

## Read a running turn or a saved conversation

The first editor shows a running turn. Stop changes only the local example. The saved conversation has a disabled input.

## Smallest example

```tsx
import { useState } from "react";
import { ChatComposer } from "@dreamlake/uikit/chat";

export function Draft() {
  const [text, setText] = useState("");
  return <ChatComposer value={text} onValueChange={setText} />;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `value` | `string` | Unset | Controlled draft. With neither value nor children, show the disabled saved input. |
| `onValueChange` | `(value: string) => void` | Unset | Update the host draft as the user types. Required for editing. |
| `onSend` | `() => void` | Unset | Submit a permitted draft while idle. |
| `onStop` | `() => void` | Unset | Stop an outstanding response when the queue action is unavailable. |
| `onQueue` | `() => void` | Unset | Queue an eligible follow-up during submitting or streaming. |
| `status` | `"idle" \| "submitting" \| "streaming"` | Idle, or streaming if busy | Select status text and send, queue or stop controls. |
| `busy` | `boolean` | `false` | Fallback for status. An explicit status takes precedence. |
| `canSend` | `boolean` | Nonblank trimmed value | Override when an attachment alone can be sent. |
| `disabled` | `boolean` | `false` | Disable the fieldset and its actions. |
| `readOnly` | `boolean` | `false` | Make the editor and its action slots inert. |
| `maxLength` | `number` | 8000 | Maximum draft length in the built-in textarea. |
| `sendLabel` | `string` | `"Send message"` | Accessible name for the idle submit action. |
| `placeholder` | `string` | Depends on view | “Write a message…” while idle, “Steer the agent…” during a response, or “Saved conversation · read only” for a saved input. |
| `context` | `ReactNode` | None | Context prefix inside the editor. |
| `contextPlacement` | `"first-line" \| "gutter"` | `"first-line"` | Reserve space on the first line or on every line. |
| `permissions` | `ChatComposerPermissionsProps` | None | Show the Built-in Agent permission control. Disable it while a turn is submitting or streaming. |
| `commands` | `ChatComposerCommands` | Unset | Supply `scopeKey`, `options` with a name (without slash) and description, and `onSelect(name)`. The host owns effects and authorization. Change the scope when switching sessions. |
| `resources` | `ChatComposerResources` | None | Search the options supplied for the current access scope. Choosing a row replaces the reference at the caret. |
| `toolbar` | `ReactNode` | None | Resource and capability controls above the input. |
| `attachments` | `ReactNode` | None | Chips and quotes above the draft. |
| `actions` | `ReactNode` | None | Controls beside the status and submit action. |
| `beforeInput` | `ReactNode` | None | Content before the editor surface. |
| `overlays` | `ReactNode` | None | Host overlay content outside the editor shell. |
| `menus` | `ReactNode` | None | Inline menu after the textarea. |
| `footer` | `ReactNode` | None | Content below the editor surface. |
| `children` | `ReactNode` | None | Replace the whole editor with a host surface. Read-only and disabled still gate it. |

Standard React `fieldset` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The component excludes native `onChange` and `onSubmit`.

## Interaction

In the built-in textarea, Enter sends or queues through the available callback. Shift+Enter inserts a newline. Enter during input method composition leaves text entry to the input method. A busy turn allows Stop when a follow-up cannot be queued.

## Permissions

The live editor uses the Built-in Agent’s 10px corners. Text uses a 14px font and 20px line height on desktop, and a 16px font and 22px line height below 860px.

The host owns `permissions.value`, either `"read-only"` or `"full-access"`. Opening the menu or moving between rows leaves the level unchanged. Enter or a tap on the other row calls `onChange(value)` once. Escape returns focus to the trigger. `disabled` prevents changes. The compact eye or shield button opens upward. Set `compact={false}` for the labeled settings button. In a custom toolbar, place `<ChatComposer.Permissions {...permissions} />` among its controls. App authorizations, project grants and host permissions still apply.

## Put controls in the native toolbar

Use `ChatComposer.Toolbar` in the `toolbar` slot when the order of several host controls matters. Its `namespace` shows the resource scope above the controls. Pass the live permission control as a child to place it between the other actions. Use the built-in `permissions` prop when that is the only control.

```tsx
import { useState } from "react";
import { Command } from "lucide-react";
import { ChatComposer } from "@dreamlake/uikit/chat";

export function ProjectDraft({ openCommands }: { openCommands: () => void }) {
  const [draft, setDraft] = useState("");
  return (
    <ChatComposer
      value={draft}
      onValueChange={setDraft}
      context="@release"
      contextPlacement="gutter"
      toolbar={
        <ChatComposer.Toolbar namespace="release">
          <button type="button" aria-label="Open in-chat slash commands"
            className={ChatComposer.toolbarButtonClass()} onClick={openCommands}>
            <Command size={13} aria-hidden />
          </button>
        </ChatComposer.Toolbar>
      }
    />
  );
}
```

| Toolbar prop | Type | Default | Use |
| --- | --- | --- | --- |
| `beforeNamespace` | `ReactNode` | None | Place a quote or switching status before the namespace. |
| `namespace` | `string \| null` | None | Show “Resources ·” and the current namespace. |
| `status` | `ReactNode` | None | Place a live status after the namespace. |
| `children` | `ReactNode` | None | Supply the commands, project instructions, permissions, dictation or model controls available to this reader. |
| `controlsId` | `string` | None | Connect the host’s expand button to the capability group with `aria-controls`. |
| `hideControls` | `boolean` | `false` | Hide the capability group while keeping the namespace and status visible. |

`ChatComposer.toolbarButtonClass(active?: boolean)` returns the Built-in Agent’s compact icon-button classes. The default is inactive. The host supplies a button or link, its accessible name and the permitted action.

## Resource insertion

Supply `resources.scopeKey` and an `options` array. Change the key when the account, conversation, project or access scope changes. Each row has a stable `id`, a `kind`, its visible `label`, the complete `insertText` and an optional `description`. Use `"context"` for an @ mention or a directive name such as `"memo"`. The host supplies the exact reference text and the permitted rows. UIKit searches this list locally.

`@` shows contexts. `:` lists the resource kinds available in this scope. `:memo`, `:memo test` and `:memo[test` find Memo rows. The search heading stays above the choices, and a short key guide stays below them. Up and Down choose a row. Enter or Tab inserts the highlighted reference and keeps the rest of the draft intact. Escape dismisses the list. A selected suffix is replaced with the active reference. Completion leaves a composing input method alone and respects `maxLength`. Empty results stay visible without submitting the draft.

The Built-in Agent supplies its own paged Memo and directive search and its account and agent command pickers. Omit `resources` when a host already owns that interaction. The `menus` and `toolbar` slots accept those existing controls.

## Map data to the panel

**Host and local state only.** AgentConversationView passes a host draft, selected workspace, permission, turn status and action callbacks. The editor can show that a response is running from the host’s active turn state. It cannot derive permission or perform a tool action from that state. Draft text and current input method composition are local until the host submits.

[See the assembled chat.](/components/chat/#assembled-chat)
