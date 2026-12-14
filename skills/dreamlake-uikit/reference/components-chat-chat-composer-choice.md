# ChatComposerChoice

Let the reader choose an available composer setting in place, such as a model or permission level.

Open the eye button to compare **Read only** and **Full access**. The compact menu prefers the space above its trigger. A full-size control opens below it. Both can move to the other side to fit. In a ChatPanel, the menu stays inside the panel and the composer keeps its height. This example only changes a local selection.

## Permission in settings

The same preference appears as a full-size control in Built-in agent settings. Open the labeled button to see its menu below the trigger.

## Short example

```tsx
import { useState } from 'react'
import { ChatComposerChoice } from '@dreamlake/uikit'

export function PermissionLevel() {
  const [value, choose] = useState('read')
  return <ChatComposerChoice label="Permission level" value={value}
    options={[{ value: 'read', label: 'Read only' }, { value: 'full', label: 'Full access' }]}
    onValueChange={choose} />
}
```

## Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` | `string` | Required | Name the menu and identify the setting. |
| `value` | `string` | Required | Identify the selected option by its value. |
| `options` | `readonly ChatComposerOption[]` | Required | Each option needs a unique `value` and a readable `label`. Add a description, icon or disabled flag when needed. |
| `onValueChange` | `(value: string) => void` | Disabled without a callback | Accept a selected value in the host. |
| `disabled` | `boolean` | `false` | Lock the trigger and close the menu. |
| `compact` | `boolean` | `false` | Show an icon control in a crowded toolbar. |
| `icon` | `ReactNode` | Selected option’s icon | Choose the trigger icon. |
| `triggerLabel` | `string` | Label and current option | Set a complete accessible name, such as “Permissions: Read only”. |
| `triggerTitle` | `string` | Accessible name | Set the native tooltip. |
| `triggerClassName` | `string` | Standard action button | Apply the Built-in Agent’s toolbar button style. |
| `valueLabel` | `string` | Selected option label or menu label | Keep a readable title when the current value is absent from the catalog. |
| `open` | `boolean` | Starts closed | Control whether the menu is open. |
| `onOpenChange` | `(open: boolean) => void` | Optional | Receive open and close requests. |
| `description` | `ReactNode` | Empty | Add context above the options. |
| `footer` | `ReactNode` | Empty | Explain which future messages the choice affects. |
| `loading` | `boolean \| ReactNode` | Off | Show “Loading choices…” or a supplied status. |
| `error` | `ReactNode` | Empty | Explain why available choices could not be loaded. |

Arrow Up or Down opens the menu. Arrow keys wrap through enabled options. Home and End reach the ends. In a standalone composer, the menu opens above the editor surface. Disabling or hiding its original control dismisses it. The current option has a check and `aria-checked`. Enter or Space selects it. Escape returns focus to the trigger. Tab continues from the trigger to the next control. Pressing outside closes the menu.

[See the permission control in the assembled chat.](/components/chat/#assembled-chat)
