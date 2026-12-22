# ChatReply

[Watch three deltas build one reply](/chat/#follow-one-stream). Pass the accumulated string as `source`.

Use ChatReply for an agent answer. Pass the authorized Markdown or the ordered blocks from the message. Choose **Read reply aloud** to try the playback controls with simulated audio state. The player appears in a separate slot, keeping Copy in place. Press Escape to stop and return focus to the trigger.

Open either reference to read the example checklist or sign-in trace in another tab. A [ChatPanel](/chat/chat-panel/) can route each link to a workspace view or a browser tab through `resolveLink`. Copy preserves the original Markdown.

## Document entries

Standalone documents use compact `ChatResource` rows: a small icon, a wrapping title, quiet type/version and an optional action at the right. The main link and new-tab action are separate keyboard targets. Inline references keep their place in prose.

Import `ChatResource` and `chatResourceStyles` from `@dreamlake/uikit/chat`. Put host-authorized sibling actions in `actions`; apply `chatResourceStyles.action` to each control. Hosts that retain their own document DOM can use the same `root`, `link`, `icon`, `content`, `title`, `meta`, `actions` and `action` slots. Apply `root` only to standalone rows. UIKit does not resolve access or fetch previews.

## Smallest reply

```tsx
import { ChatReply } from "@dreamlake/uikit/chat";

<ChatReply sender="Test reviewer" source="All **18 tests** passed." />
```

## Props

| Prop | Type | Default | How to use it |
| --- | --- | --- | --- |
| `source` | `string` | Omitted | Render the original permitted text and use it for Copy. |
| `format` | `"text" \| "markdown"` | "markdown" | Set explicitly for known rich user content. |
| `sender` | `string` | Omitted | Show recorded attribution beside Copy. |
| `avatar` | `ReactNode` | Omitted | Place an authorized avatar and sender together at the left, with actions and Copy at the right. |
| `label` | `string` | Accessible name falls back to sender or role | Name the article; it can also supply the signature in conversation appearance. |
| `timestamp` | `string` | Omitted | Display a formatted recorded time without moving Copy. |
| `dateTime` | `string` | Omitted | Machine-readable value for the time element. |
| `status` | `string` | Omitted | Display the host’s status for this message. |
| `children` | `ReactNode` | Body from source | Override the rendered body and keep the original source for Copy. |
| `attachments` | `ReactNode` | Omitted | Place authorized attachments with the message. |
| `actions` | `ReactNode` | Omitted | Extra actions supplied by the host. Pass only actions allowed in this view. |
| `references` | `Record<string, { title: string, href: string }>` | Omitted | Map exact directive text to a title and a link this viewer may open. Omit the map for inert previews. |
| `renderDirective` | `ChatContentProps["renderDirective"]` | Omitted | Render DreamLake directives through a live, authorized renderer. |
| `onCopyText` | `(source: string) => void \| Promise<void>` | Browser clipboard | Copy the original string. Success and failure are announced. |
| `onReply` | `() => void` | Omitted | Enable the live Reply action. |
| `onSpeak` | `() => void` | Omitted | Handle Read aloud or Stop reading. |
| `speaking` | `boolean` | false | Show the active playback action. |
| `onFork` | `() => void` | Omitted | Handle Fork in the live host. |
| `onRewind` | `() => void` | Omitted | Handle Rewind in the live host. |
| `readOnly` | `boolean` | false | Suppress the built-in live actions and live directive renderer. |
| `className` | `string` | Omitted | Add classes to the article. |
| `role` | `"assistant" \| "system" \| "tool"` | `"assistant"` | Identify the recorded origin. |
| `blocks` | `readonly ChatReplyBlock[]` | Omitted | Show authorized blocks in source order. |
| `playback` | `ChatPlaybackProps` | Omitted | The footer holds the read-aloud button. Pass a `controlsHost` element in the composer’s `aboveEditor` slot to keep controls accessible as the conversation scrolls. Use a shared open message ID when several replies target the same element. The default player expands inline. The host owns playback and volume. |

Each block has a stable `id` and a `kind`. Text and Markdown take `text`. A resource takes `title` and optional `href` and `description`. A result takes `title`, readable `text` and optional literal `source`. Supply a distinct raw `source` only when readers need to compare a rendered result with its original data. Omit it for a single view. Inspect tool history in [ChatToolCalls](/chat/chat-tool-calls/). Copy uses the original source when supplied. With blocks alone, it copies their visible text and resource titles.

DreamLake inline references and supported block directives render in place. Unknown directives keep their literal text and line breaks. References stay inert until the host supplies an exact match. A live host can supply an authorized directive renderer. The host owns resource access and passes only facts available to the viewer.

## Release checklist

Example Memo for PR #42 · Session cookie scope

- Run the auth, session and redirect suites against the same commit.
- Confirm that signing in takes the browser to the dashboard within 30 seconds.
- Block the merge if the browser report is missing or the redirect fails.

## Sign-in trace

Example Artifact from the recovered browser log for build 421

| Time | Browser event |
| --- | --- |
| 10:40:02 | The callback returns a 302 redirect and sets a session cookie scoped to `/auth`. |
| 10:40:03 | The browser requests `/dashboard` without a session cookie and returns to `/login`. |
| 10:40:32 | The test times out waiting for the dashboard. |

[See the assembled chat.](/chat/#assembled-chat)

Pass an `avatar` alongside `sender` for a compact identity row: avatar, name, then adjacent message actions and Copy. The timestamp occupies a separate centered line below this row. The same slot is available on `ChatBubble` and `ChatMessage`; omitting it preserves their existing signature layout. The create-thread action uses `GitBranchPlus`.

Message actions keep their labels out of the signature row. Hover or keyboard focus shows a viewport-aware hint for one second; leaving, clicking or pressing Escape dismisses it earlier. Accessible button names remain available after the hint disappears. `MessageAction` supplies the same behavior for host-owned actions such as Edit and Delete, without native browser tooltips or extra layout wrappers.

## Compact message signatures

Fork and Copy stay beside the author. Expanded secondary actions inherit the signature alignment: own-message controls stay right-aligned, while other-human and agent controls stay left-aligned. In narrow panels, **More message actions** reveals secondary controls below the signature; the timestamp stays centered beneath all controls. Touch targets remain 36px. Keyboard activation focuses the first revealed control, and Escape returns to More. After a pointer click, focus stays on More; Escape there closes the disclosure and does not reach an enclosing panel. Resizing or closing the disclosure preserves host action state, including an open task review. When the message footer reaches 22rem with a fine pointer or 32rem with a coarse pointer, the same controls appear inline and **More message actions** disappears. Long names truncate visually without changing their accessible text.

### Authorized archive text

`ChatContent` also accepts optional `renderText(text, key, { code })` and
`renderLink(href, children)` React render hooks for hosts with an explicit file
preview binding. Text decoration excludes link labels, fenced code and resource
directives. Returning `undefined` from the link hook preserves ordinary sanitized
navigation. Local `file:///` references never navigate; an authorized host can
render a preview button, while unbound history keeps them inert. The hooks never
supply host authority and do not enable raw HTML or remote images.

Text/link hooks may be fresh functions on each host render. Their rendered controls retain DOM identity and keyboard focus while receiving the current callbacks; they do not retain an earlier host binding.
