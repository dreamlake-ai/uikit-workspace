# ReasoningBlock

Use ReasoningBlock for a short progress summary the provider released for display.

## Using the component

The short excerpt appears on the same quiet line as the Built-in Agent’s shared summary. The named action sits after the excerpt. A screen reader can read the excerpt before reaching that action. Select **Show summary** to open the detail. Select **Hide summary** or press Escape to close it. A keyboard reader can focus and scroll a long detail inside the panel. Pass only text the provider shares for display. If a stream ends early or the provider withholds the summary, describe what happened in the status or note.

## Props

| Prop | Type | Use |
| --- | --- | --- |
| `summary` | `string` | Required excerpt or availability label. It stays visible when collapsed. |
| `children` | `ReactNode` | Optional public detail. Without it, the excerpt has no toggle. |
| `open`, `onOpenChange` | `boolean`, `(open: boolean) => void` | Let the host control disclosure. The callback also reports changes in uncontrolled use. |
| `defaultOpen` | `boolean` | Start an uncontrolled disclosure open. Defaults to `false`. |
| `alwaysOpen` | `boolean` | Show the detail without a second toggle in an already expanded timeline or detail view. Defaults to `false`. |
| `toggleLabels` | `{ show: string; hide: string }` | Put a named action beside the excerpt. By default the excerpt itself is the toggle. |
| `detailLabel` | `string` | Name the scrollable detail for assistive technology. Defaults to `Shared summary`. |
| `status`, `note` | `ReactNode` | Keep a brief status or availability note visible when the reader closes the disclosure. Status changes are announced politely. |

The root accepts standard `div` attributes. A live update keeps the reader’s open or closed choice. Keep private reasoning out of the excerpt and detail.

[See it in the assembled chat.](/components/chat/#assembled-chat)
