# ChatAttachment

Use ChatAttachment for a file, selected page or other context attached to a message or draft. Select the chip to open its preview in place.

```tsx
import { ChatAttachment } from '@dreamlake/uikit'

export function AttachedFile() {
  return <ChatAttachment kind="File" label="checks.txt">31 tests passed.</ChatAttachment>
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` | `string` | Required | Names the reference, preview and remove action. |
| `kind`, `icon`, `thumbnail` | `string`, `ReactNode`, `ReactNode` | Optional | Show the kind and a visual beside the label. A thumbnail takes the place of the icon. The default icon is a paperclip. |
| `children` | `ReactNode` | Optional | Supplies the authorized preview. Its content mounts when the reader opens the chip. A chip with no preview shows its label. |
| `onRemove`, `removeLabel` | `() => void`, `string` | Optional | Adds a separate remove button. Its default accessible name includes the attachment label. The host removes it from the draft. |
| `open`, `defaultOpen`, `onOpenChange` | `boolean`, `boolean`, `(open: boolean) => void` | Starts closed | Use `open` and the callback to control the disclosure. Use `defaultOpen` for a local initial state. |
| `disabled`, `readOnly` | `boolean` | `false` | Disabled locks the chip. Read-only hides remove and permits an available preview. |

Enter or Space opens a preview and moves focus to its Back button. Back or Escape closes it and returns focus to the chip. Pass the chip through the `attachments` slot on ChatMessage or ChatComposer. Supply only preview content the viewer can read. [See the assembled chat](/components/chat/#assembled-chat).
