# ChatAttentionSummary

Use ChatAttentionSummary in the empty panel to show which sessions need a reply, which results need review and which runs failed.

Pass **groups** with a stable **id**, **label**, and **items**. A group can supply a recorded **count** when the list contains only a page of results. An item needs an **id** and **title**. Its **detail**, **at**, **kind**, **icon**, **href** and **action** are optional. Use the host’s authorized route for **href**. The title and its Open or Reply label share one destination and one keyboard stop. Links support keyboard and normal browser navigation.

Set **status** to `loading`, `error` or `ok` (default). Provide **error** for a failed read, **loadingContent** for a custom progress line, or **note** to explain source coverage. An empty result has its own message. **title** defaults to “What Needs You” and **label** to “What needs you.” Provide **onClose** or **onAsk** to show those actions. The component makes no requests.

[See the assembled panel](/components/chat/#assembled-chat).
