# Transient native message hints — December 20

Before: UIKit main `6a90b182`, native browser title on compact message actions. After: same action button, focus/ref and geometry, with a shared theme-aware Tooltip dismissed after one second or on click, Escape, blur or pointer leave. The Tooltip mounts only during that brief hint; long transcripts do not allocate a floating observer for every inactive action.

Both states use the same built ChatBubble specimen, viewport (1000 × 760), action and message crop. Light/dark captures passed automatic hint dismissal, stable focused button and unchanged 576 × 73.5px message geometry. Product keyboard hints retain accessible names when dismissed. The screenshot browser uses reduced motion to make comparison repeatable.

| Theme | Before | After |
| --- | --- | --- |
| Light | ![Before, light](before-light.png) | ![After, light](after-light.png) |
| Dark | ![Before, dark](before-dark.png) | ![After, dark](after-dark.png) |

Validation: 20 focused message/action/tooltip tests, cold UIKit TypeScript, library build, docs build (102 pages), docs-sync and generated-reference check. A cross-agent source review found no blocker. Normal hosted checks are not represented by these local results. The build refreshed a pre-existing stale ChatComposer reference from its existing nativeFieldSizing documentation; no composer behavior changed.
