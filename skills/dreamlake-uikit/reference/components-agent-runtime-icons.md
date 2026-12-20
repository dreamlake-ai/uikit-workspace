# Agent Runtime Icons

This small custom set identifies the runtime behind a conversation. The visible names remain literal: `agy` and `dsh` are runtime identifiers, not guessed brand expansions. Runtime identity is separate from the selected model; callers should use a truthful generic fallback when a runtime is unknown.

Each mark uses a 24 × 24 view box, a 2 px centered stroke with round caps and joins, and a 1 px safe zone. The paths stay sparse so they remain distinct at 16 px. Embr keeps its curved profile-and-eyes mark; the other marks use code, branching, hosted-window, and four-ray motifs.

## Exports

- `EmbrIcon`
- `CodexIcon`
- `AgyIcon`
- `DshIcon`
- `ClaudeIcon`
- `AgentRuntimeIcon` with the `"embr" | "codex" | "agy" | "dsh" | "claude"` runtime union

The individual icons and selector share one SVG frame and accept the same `size`, SVG attributes, and optional accessible `title`.
