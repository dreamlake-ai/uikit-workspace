# ChatComposerChoice

Let the reader choose an available composer setting in place, such as a model or permission level.

## Using the component

The choice opens next to the control. A check identifies the current model or permission setting. Selecting an option calls onValueChange and closes the list. The host supplies the new value. This example keeps the permission choice in local state. Use labels a reader understands and identify unavailable options.

## Props

label names the choice. value is the selected option value. options contains value and label and can include description and disabled. onValueChange accepts the newly selected value.

Set disabled or omit onValueChange to disable the control. Use open and onOpenChange for a host-controlled list. compact, icon and triggerLabel customize the trigger. Use triggerTitle for the tooltip, triggerClassName for the button class and valueLabel to change the visible selected text. All three are optional strings. Options can include an icon. Each option uses its label as its accessible name. A screen reader announces its description separately. description and footer add context. Supply loading or error when a catalog is unavailable. Use the arrow keys, Home and End to move between available options. Escape closes the inline list and returns focus to its trigger. Selecting an available option closes the list and reports its value.

[See it in the assembled chat.](/components/chat/#assembled-chat)
