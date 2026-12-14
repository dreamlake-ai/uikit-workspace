# ReasoningBlock

Use ReasoningBlock to show a progress summary the provider explicitly shared. Open the interrupted summary to read its available text.

## Schema and states

Use the source’s public excerpt and availability. An interrupted summary can retain its released portion. A withheld summary has an availability note. Neither a missing summary nor a running tool supplies text to fill in.

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `summary` | `string` | Required | Use the shareable excerpt or a factual availability label. |
| `children` | `ReactNode` | Omitted | Supply the released detail. With no detail the excerpt has no toggle. |
| `open` | `boolean` | Uncontrolled | Set the open state from the host. |
| `defaultOpen` | `boolean` | false | Start an uncontrolled summary open. |
| `onOpenChange` | `(open: boolean) => void` | Omitted | Receive changes from the disclosure. |
| `alwaysOpen` | `boolean` | false | Show the body inside an already expanded timeline item. |
| `toggleLabels` | `{ show: string; hide: string }` | Omitted | Name the button separately from the excerpt. The default makes the excerpt the toggle. |
| `detailLabel` | `string` | Shared summary | Name the scrollable detail region. |
| `status` | `ReactNode` | Omitted | Announce a brief status while the disclosure is open or closed. |
| `note` | `ReactNode` | Omitted | Explain a redaction, truncation or interruption. |
| `className` | `string` | Omitted | Add classes to the root div. |

Standard div attributes are forwarded. Enter opens the named button. Escape returns focus to it. A screen reader encounters the excerpt before the named action.

## Smallest example

```tsx
import { ReasoningBlock } from "@dreamlake/uikit";

<ReasoningBlock summary="Checked the unit report">18 tests passed.</ReasoningBlock>
```

[State guide](/components/chat/#from-a-record-to-a-view) · [Assembled chat](/components/chat/#assembled-chat)
