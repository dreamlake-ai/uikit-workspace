# ChatComposer

Use ChatComposer for a multiline draft beneath a conversation. Supply the draft and the actions that the user can perform. Use [the aboveEditor slot](/chat/chat-composer-slots/) for a reply player between model selection and the input box.

## Write a message or choose a command

Select **@release** or press Backspace at the start of the draft. Switch to **@qa** and search for a Memo to see how the available resources change. Switching keeps your draft and resets access to read-only. The switch is disabled during a running turn.

Type `/` and use Up or Down to move the highlight. Home and End jump to the first or last command. Moving the pointer selects the same row that Enter will use.

Place the caret after `:memo`, select a Memo and try **Preview**. Open the command button over your draft and press Escape to keep writing. Try `/review PR #43` in an empty input. Selecting a command fills the draft. Only Send adds a message.

## Read a running turn or a saved conversation

Type a follow-up while the comparison is running. Queue it, stop the run and edit the returned draft. Send it to start a new local run. The saved editor stays read-only.

## Smallest example

```tsx
import { useState } from "react";
import { ChatComposer } from "@dreamlake/uikit/chat";

export function Draft() {
  const [text, setText] = useState("");
  return <ChatComposer value={text} onValueChange={setText} />;
}
```

## Textarea sizing

The release review example lets the browser grow the textarea between 84 and 240 px. If a host supplies `field-sizing: content` and its own height bounds, it can enable `nativeFieldSizing` to avoid measuring the draft on every keystroke. Browsers without support keep measured sizing.

## Props

| Prop                | Type                                      | Default                    | Use                                                                                                                                                                                                         |
| ------------------- | ----------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`             | `string`                                  | Unset                      | Controlled draft. With neither value nor children, show the disabled saved input.                                                                                                                           |
| `nativeFieldSizing` | `boolean`                                 | `false`                    | Let supporting browsers size the textarea when the host supplies the CSS.                                                                                                                                   |
| `onValueChange`     | `(value: string) => void`                 | Unset                      | Update the host draft as the user types. Required for editing.                                                                                                                                              |
| `onSend`            | `() => void`                              | Unset                      | Submit a permitted draft while idle.                                                                                                                                                                        |
| `onStop`            | `() => void`                              | Unset                      | Stop an outstanding response when the queue action is unavailable.                                                                                                                                          |
| `onQueue`           | `() => void`                              | Unset                      | Queue an eligible follow-up during submitting or streaming.                                                                                                                                                 |
| `status`            | `"idle" \| "submitting" \| "streaming"`   | Idle, or streaming if busy | Select status text and send, queue or stop controls.                                                                                                                                                        |
| `busy`              | `boolean`                                 | `false`                    | Fallback for status. An explicit status takes precedence.                                                                                                                                                   |
| `canSend`           | `boolean`                                 | Nonblank trimmed value     | Override when an attachment alone can be sent.                                                                                                                                                              |
| `disabled`          | `boolean`                                 | `false`                    | Disable the fieldset and its actions.                                                                                                                                                                       |
| `readOnly`          | `boolean`                                 | `false`                    | Make the editor and its action slots inert.                                                                                                                                                                 |
| `inputRef`          | `React.Ref<HTMLTextAreaElement>`          | None                       | Focus the built-in editor or restore a selection.                                                                                                                                                           |
| `maxLength`         | `number`                                  | 8000                       | Maximum draft length in the built-in textarea.                                                                                                                                                              |
| `sendLabel`         | `string`                                  | `"Send message"`           | Accessible name for the idle submit action.                                                                                                                                                                 |
| `placeholder`       | `string`                                  | Depends on view            | “Write a message…” while idle, “Steer the agent…” during a response, or “Saved conversation · read only” for a saved input.                                                                                 |
| `namespace`         | `{ value, options, onChange, disabled? }` | None                       | Controlled workspace prefix. Each option supplies `slug` and `name`. The host supplies permitted workspaces and updates the resource scope when the selected slug changes. Takes precedence over `context`. |
| `context`           | `ReactNode`                               | None                       | Context prefix inside the editor.                                                                                                                                                                           |
| `contextPlacement`  | `"first-line" \| "gutter"`                | `"first-line"`             | Reserve space on the first line or on every line.                                                                                                                                                           |
| `permissions`       | `ChatComposerPermissionsProps`            | None                       | Show the Built-in Agent permission control. Disable it while a turn is submitting or streaming.                                                                                                             |
| `commands`          | `ChatComposerCommands`                    | Unset                      | Supply `scopeKey`, `options` with a name (without slash) and description, and `onSelect(name, args?)`. The host owns effects and authorization. Change the scope when switching sessions.                   |
| `resources`         | `ChatComposerResources`                   | None                       | Search the options supplied for the current access scope. Choosing a row replaces the reference at the caret.                                                                                               |
| `toolbar`           | `ReactNode`                               | None                       | Resource and capability controls above the input.                                                                                                                                                           |
| `attachments`       | `ReactNode`                               | None                       | Chips and quotes above the draft.                                                                                                                                                                           |
| `actions`           | `ReactNode`                               | None                       | Controls beside the status and submit action.                                                                                                                                                               |
| `eyebrowLeading`    | `ReactNode`                               | None                       | Leading content in the shared compact row above the editor.                                                                                                                                                 |
| `eyebrowTrailing`   | `ReactNode`                               | None                       | Trailing content in the shared compact row above the editor.                                                                                                                                                |
| `aboveEditor`       | `ReactNode`                               | None                       | Optional content between the compact row and the editor.                                                                                                                                                    |
| `inputTrailing`     | `ReactNode`                               | None                       | Fixed top-right editor control; reserves 32px at the textarea's inline end.                                                                                                                                 |
| `footerLeading`     | `ReactNode`                               | None                       | Bottom-row content at the left, before the trailing controls.                                                                                                                                               |
| `footerTrailing`    | `ReactNode`                               | None                       | Bottom-row content immediately before the built-in send control.                                                                                                                                            |
| `statusLabel`       | `ReactNode \| null`                       | Automatic status text      | Override the composer status label; `null` hides it.                                                                                                                                                        |
| `beforeInput`       | `ReactNode`                               | None                       | Content before the editor surface.                                                                                                                                                                          |
| `overlays`          | `ReactNode`                               | None                       | Host overlay content outside the editor shell.                                                                                                                                                              |
| `menus`             | `ReactNode`                               | None                       | Inline menu after the textarea.                                                                                                                                                                             |
| `footer`            | `ReactNode`                               | None                       | Content below the editor surface.                                                                                                                                                                           |
| `children`          | `ReactNode`                               | None                       | Replace the whole editor with a host surface. Read-only and disabled still gate it.                                                                                                                         |

Standard React `fieldset` attributes pass through, including `id`, `className`, `ref`, accessible names and DOM events. The component excludes native `onChange` and `onSubmit`.

## Interaction

In the built-in textarea, Enter sends or queues through the available callback. Shift+Enter inserts a newline. Enter during input method composition leaves text entry to the input method. A busy turn allows Stop when a follow-up cannot be queued.

### Slash commands and the host

Use `commands.open` and `onOpenChange` to open the picker from the toolbar without modifying the draft. The picker also recognizes a single line beginning with a slash command. Enter or Tab selects the highlighted row. While a command is pending, Send, Queue and modified Enter cannot submit the command as chat text. Escape closes the picker. Set `loading` or `error` to replace stale choices while the host updates the catalog.

UIKit handles editing, selection, menus, focus and submission controls. The host owns access checks, command execution, argument validation, session drafts, model availability, streaming and cancellation. The example uses local state throughout.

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
  const [workspace, setWorkspace] = useState("release");
  return (
    <ChatComposer
      value={draft}
      onValueChange={setDraft}
      namespace={{
        value: workspace,
        onChange: setWorkspace,
        options: [
          { slug: "release", name: "Release engineering" },
          { slug: "qa", name: "Quality assurance" },
        ],
      }}
      toolbar={
        <ChatComposer.Toolbar namespace={workspace}>
          <button
            type="button"
            aria-label="Open in-chat slash commands"
            className={ChatComposer.toolbarButtonClass()}
            onClick={openCommands}
          >
            <Command size={13} aria-hidden />
          </button>
        </ChatComposer.Toolbar>
      }
    />
  );
}
```

| Toolbar prop      | Type             | Default | Use                                                                                                           |
| ----------------- | ---------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| `beforeNamespace` | `ReactNode`      | None    | Place a quote or switching status before the namespace.                                                       |
| `namespace`       | `string \| null` | None    | Show “Resources ·” and the current namespace.                                                                 |
| `status`          | `ReactNode`      | None    | Place a live status after the namespace.                                                                      |
| `children`        | `ReactNode`      | None    | Supply the commands, project instructions, permissions, dictation or model controls available to this reader. |
| `controlsId`      | `string`         | None    | Connect the host’s expand button to the capability group with `aria-controls`.                                |
| `hideControls`    | `boolean`        | `false` | Hide the capability group while keeping the namespace and status visible.                                     |

`ChatComposer.toolbarButtonClass(active?: boolean)` returns the Built-in Agent’s compact icon-button classes. The default is inactive. The host supplies a button or link, its accessible name and the permitted action.

## Model and capability choices

Use `ChatComposer.Choice` for a choice such as a model. In the example, choose **Reasoning** and then choose its effort level. **Fast** applies immediately.

For a dependent choice, set `onAdvance` on the parent option. In that callback, replace the label, value and options and supply `onBack` to return to the first list. The trigger stays anchored. Right arrow enters the next step. Left arrow or Escape returns focus to the parent option. Commit in `onValueChange` on the last step and clear pending state when `onOpenChange(false)` fires. Keep the trigger’s `valueLabel` and `triggerLabel` tied to the committed choice.

Descriptions, options and the footer scroll together in a short panel. Reopening the menu brings the selected option into view. Supply a `label`, current `value`, `onValueChange` and `options` with a stable `value`, visible `label` and optional `description`, `disabled` and `icon`. The host can pass `loading`, `error` and `valueLabel` while refreshing available models.

## Resource insertion

Supply `resources.scopeKey` and an `options` array. Change the key when the account, conversation, project or access scope changes. Each row has a stable `id`, a `kind`, its visible `label`, the complete `insertText` and an optional `description`. Use `"context"` for an @ mention or a directive name such as `"memo"`. The host supplies the exact reference text and the permitted rows. UIKit searches this list locally.

`@` shows contexts. `:` lists the resource kinds available in this scope. `:memo`, `:memo test` and `:memo[test` find Memo rows. The search heading stays above the choices, and a short key guide stays below them. Up and Down choose a row. Enter or Tab inserts the highlighted reference and keeps the rest of the draft intact. Escape dismisses the list. A selected suffix is replaced with the active reference. Completion leaves a composing input method alone and respects `maxLength`. Empty results stay visible without submitting the draft.

The Built-in Agent supplies its own paged Memo and directive search and its account and agent command pickers. Omit `resources` when a host already owns that interaction. The `menus` and `toolbar` slots accept those existing controls.

## Map data to the panel

**Host and local state only.** AgentConversationView passes a host draft, selected workspace, permission, turn status and action callbacks. The editor can show that a response is running from the host’s active turn state. It cannot derive permission or perform a tool action from that state. Draft text and current input method composition are local until the host submits.

[See the assembled chat.](/chat/#assembled-chat)
