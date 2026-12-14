# ChatAttachment

Use ChatAttachment for context attached to a draft or message. Select a chip to inspect its available preview.

## Inspect an attached report

## Edit attachments in a draft

The log has a local preview and can be removed. The page chip records context without an open or remove action.

## Smallest example

```tsx
import { ChatAttachment } from "@dreamlake/uikit";

export function FileChip() {
  return <ChatAttachment label="checks.txt" kind="File">18 tests passed.</ChatAttachment>;
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` | `string` | Required | Names the chip, preview and default remove action. |
| `kind` | `string` | Unset | Short kind such as File, Page or Selection. |
| `icon` | `ReactNode` | Paperclip | Decorative mark when no thumbnail is supplied. |
| `thumbnail` | `ReactNode` | Unset | Takes precedence over the icon. |
| `children` | `ReactNode` | None | Permitted preview. Its content mounts only while open. |
| `onRemove` | `() => void` | Unset | Adds a separate remove action in an editable draft. |
| `removeLabel` | `string` | “Remove” plus label | Accessible name of the remove button. |
| `open` | `boolean` | Local state | Controlled preview state. Update it in onOpenChange. |
| `defaultOpen` | `boolean` | `false` | Initial uncontrolled preview state. |
| `onOpenChange` | `(open: boolean) => void` | Unset | Reports a requested open or close. |
| `disabled` | `boolean` | `false` | Disables the chip’s controls and hides its preview. |
| `readOnly` | `boolean` | `false` | Hides removal and keeps an available preview readable. |

ChatAttachment accepts its listed props. Put it in the attachments slot of ChatMessage or ChatComposer.

## Interaction

Enter or Space toggles an available preview. Escape closes it and returns focus to the chip. With no preview the chip is readable text.

## Map data to the panel

**Recorded data.** The app replay reference with `body.kind="attachment"` provides a `label`, `messageId` and `resourceId`. The reference can identify a chip and its message. It does not provide a preview URL. The Built-in Agent also converts known file names, pages and selections into chips.

**Host and local state.** A host supplies permitted preview content and decides whether removal is allowed. The disclosure is a local choice.

[See the assembled chat.](/components/chat/#assembled-chat)
