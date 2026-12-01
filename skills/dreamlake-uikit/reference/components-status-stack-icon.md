# StatusStackIcon

Use an 18px stack in a group row to summarize recorded descendant outcomes.
Green means passed, red means failed, amber means running, and neutral means other. Layers indicate
which categories are present; their area and number are **not percentages**.
Exact counts remain in the accessible label or the containing control's description.

A clear lower-right outcome mark leads: red × when any entry failed, amber running
when an entry is running and none failed, or the blue completion check described
below. Failure takes priority over running. Other states have no outcome mark; the counts remain available to assistive technology.

Layers use faint opaque pastel fills. Lower layers fade toward the neutral surface so
foreground status remains clear without colors showing through overlapping layers.
The resting stack fills its 24-unit drawing box more fully than before — each layer
is 20 units wide and the stack reaches about 2 units from the top and bottom edges,
roughly a tenth larger than the earlier 18-unit footprint — while the rendered slot
stays `size` px (18 by default), so rows and neighboring labels do not shift.
Two- and three-layer stacks share close, evenly spaced geometry; four categories
use a tighter gap to stay within the same bounds. Two categories
stay centered in the same slot. The completion check remains blue.

## Counts and completeness are explicit

Pass `counts={{ passed, failed, running, other }}` and the required `complete` boolean.
`running` is optional and defaults to zero for existing callers. Use it only for
explicitly executing entries, not queued or missing reports. Count every expected leaf once, independently of collapsed groups, filtering or
pagination. The caller maps its domain outcomes. Missing, queued, skipped,
deselected, cancelled or inconclusive entries cannot silently become passes;
`other` is deliberately not called pending because some of these are terminal.
Execution errors may be classified as failed by the caller's policy.

The bottom-right check appears only when `complete === true`, at least one entry
exists, and every counted entry passed. The stack is green in that case; the check
is `#23aaff`. An incomplete inventory with only reported passes remains a green
stack **without** a completion check. Do not invent an extra neutral entry to encode
unknown cardinality: pass `complete={false}`. An empty inventory is neutral and
never receives a check. Negative, fractional, non-finite or unsafe counts display
neutral status unavailable rather than success.

## Accessibility and compact rows

By default the icon has `role="img"` and announces exact counts plus completeness.
`label` prepends group context. The icon has no focus target or independent action.
Use `decorative` when the containing button already announces the same counts.
`CollectionRow`'s leading icon slot is decorative by default, so put exact counts
in the group button's accessible description and use a decorative status stack.
Keep the group title's expansion action and trailing chevron unchanged; this icon
summarizes outcomes and does not control disclosure.

The component has no evaluation schema, data fetching, inferred test hierarchy or
status aggregation logic. Keep those responsibilities with the caller. It uses
existing semantic green/red/neutral colors and stays within the icon bounds.

## Collection disclosure states

`active={selected}` marks the group as selected or expanded; the default is `false`.
What it shows depends on the outcome:

- **Decided outcome** (a red × or the blue completion check): the layers fade and
  collapse toward the center while the mark grows to a full-size centered check or
  cross. The row then reads as "this group, and its verdict". The SVG carries
  `data-settled="true"` in this state.
- **Running or undecided** (amber ring, or no mark at all): the layers hold the full
  fan so the row still reads as a group in progress, and the running ring stays
  with the stack. The SVG carries `data-open="true"` only.

`active` changes only what is drawn. The accessible label, the exact counts, the
`role="img"` contract and the `size` slot are the same in every state, so a selected
row announces nothing new and nothing around it moves.

Hover or keyboard focus gives a smaller fan; it never collapses an already active
stack, and a settled stack ignores hover and focus hints. On the fan every layer
moves, the bottom one included: the whole stack eases left, the top layer rises and
the bottom drops, and each layer tilts about its own center so the fan opens above,
below and to the left without shrinking. The outcome mark drifts a little with the
stack instead of staying pinned. The icon slot and neighboring label stay fixed.

Pointer hover applies only on hover-capable devices; keyboard focus uses
focus-visible intent. A mouse or touch collapse returns to rest after pointer leave
without needing to blur the control. Reduced motion removes the layer and mark
transitions while retaining distinct resting, hover, expanded and settled states.
Colors do not change between states: passed stays green, failed red, running amber,
and the completion check `#23aaff`.

`CollectionRow` and `[data-keyboard-row]` provide row hover/focus automatically.
For a custom row, put `data-collection-motion` on its existing interactive host.
Keep disclosure state with that host; the icon adds no click handler or focus target.
`BindrCollectionIcon open` and `CollectionEntry expanded` share the same fan hint
but never settle; the settled state is specific to this icon's outcome mark.
Do not add whole-icon bounce handlers or override the shared layer transforms.
