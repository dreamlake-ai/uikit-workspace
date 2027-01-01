# Workflow Canvas

`WorkflowCanvas` draws a **Workflow v2 spec** as an interactive flow-chart. Like
[`PipelineGraph`](reference/pipeline-view-pipeline-graph.md) it is purely presentational —
you hand it one typed JSON object and it renders the graph, with **no data
fetching of its own**. `WorkflowThumb` is the paired static mini-render.

A **workflow** is a spine of ordered **stages** whose member nodes do the work —
deterministic **compute** (UDFs), judgment-making **agents** (`uda`), statistical
**samplers**, and **control flow** — joined by typed data edges. Unlike a
pipeline (a *derived* view of traced Python), a workflow spec is **authored**:
pushed from the CLI, versioned, and rendered here for review.

For the full node vocabulary — every family's fields, the artifact type system,
run states — see [Node Types](reference/workflow-view-node-types.md).

## Shared DNA with PipelineGraph

This is the same canvas language as `PipelineGraph`, reused rather than
re-implemented: the beige dot-grid plane, the `156 × 72` status-tinted cards, the
orthogonal rounded edges that run around cards, the connector-tag pills
(drag one to rebend its edge), and pan / zoom / drag. The edge states use the
same six words, and the cards share the same chrome. Layout and routing come
from the [flow engine](#connectors) below. What's new is the **data model** (a typed, authored spec instead of
a traced pipeline) and one structural idea: **stages are hubs.**

## Stages are hubs

The spine is the ordered list of stages; every other node is a **member** that
fans out from its stage. Work visibly converges into a stage node and fans back
out to the next stage's members:

- an **intra-stage** data edge draws directly member → member;
- a **cross-stage** edge routes *through* the downstream stage node — drawn as
  two segments (source member → stage, then stage → target member);
- a **source member** (no inbound edge) gets a dispatch fan from its own stage;
- a plain stage → stage spine edge appears only where no member path already
  connects two consecutive stages.

Stages **group and order** the work; they are **not barriers** — cross-stage
edges are legal (GitLab's stageless-pipeline lesson).

## A workflow, mid-run

The demo below is the `driving-scene-annotation` workflow — model pre-labels
routed by a confidence **switch** to auto-accept, sampled review, or expert
review; the three label streams merge on a `collect` port; an **approval** gate
protects the release. It's caught mid-run: ingest and triage are `done`, both
review agents are `progress` with **fanned-out sub-agents** stacked beneath them,
and the release gate is still `queued`.

**Drag** to pan, **scroll** (or two-finger drag) to pan, **⌘/ctrl-scroll or
pinch** to zoom, **click** a node to select it. Switch the layout with the
**orientation toggle** (top-right) — `vertical` (root at top) or `horizontal`
(root at left).

## The run overlay

The spec is static; runtime state arrives as two lightweight overlays, keyed by
spec node id — exactly the `PipelineGraph` pattern:

- **`statusByNodeId`** — each node's run state (`idle` · `queued` · `progress` ·
  `done` · `error` · `skipped`). It tints the card and drives every edge's
  derived flow, so animating a run is just feeding new states in.
- **`agentsByNodeId`** — the live **agent instances** a `uda` node fans out
  during a run; each is a compact card, joined to its node by a quiet connector —
  stacked **below** the card in the horizontal layout, off its **right** side in
  the vertical one, so they never sit on the flow edge.

Here is a smaller two-stage blueprint with the same overlay (legend off; the
orientation switcher stays). Toggle the layout to see one spec re-laid-out:

## Connectors

The canvas places all cards and routes all connectors together. A connector
never passes behind a card and never lies on another connector. Connectors that
travel together form a **cable**: a ribbon with even spacing, corners around one
centre, and one wire order from end to end. Each wire keeps its own state.

Click a ribbon to spread its wires. Click it again to close it.

### Graphs that grow

Give the canvas a spec with more nodes and it makes room. Cards on screen keep
their order and move little, connectors stay on their cards in every frame, and
new connectors draw in from their source. With reduced motion the new layout
appears at once. A new `layoutKey` starts with a fresh layout.

A removed connector goes back to its source. When the graph rests, and a fresh
layout is clearly easier to read, all cards move there once, slowly. Cards that
a person placed prevent this move, and `settle={false}` turns it off.

### Cable modes

- `auto` groups edges with the same cable name, then edges that share a source
  or a target, then edges that share a route.
- `named` groups only edges with the same cable name.
- `off` gives each connector its own full spacing.

### Connector states

A connector is neutral at rest, also when its data has arrived (`ok`, "delivered").
It has a colour only while something happens on it: `running` is blue and moves,
`stalled` is amber and needs a person, `error` is red. No connector is green. Each
state also has its own dash, width or end mark. A new state runs along the wire from
source to target. Click a wire to see it.

On a `running` wire short strokes travel from source to target. The browser moves
them on its own, so a graph that works costs no style or paint work at rest. With
reduced motion the wire shows still dashes. `FlowConnectors` renders again only when
a prop changes: keep `states` and `emphasis` stable while your canvas pans.

### Before and after

### Use the connectors with your own cards

`layoutFlow` is a pure function: sizes in, places and routes out.
`FlowConnectors` draws only the wires, in an `<svg>` under your cards.
`useFlowLayout` keeps the layout of a graph that changes, and
`useFlowTransition` moves cards and wires in one motion.

With `pinch`, a clip holds each wide ribbon together. It stands next to the source, and a long ribbon
has a second clip where the wires part. Between the two clips the wires are one twisted rope, as thick
as two wires and in their neutral colour. Data that flows still moves on it. Wires that end close
together on a card have no arrowhead. When two cards are almost in line, the wire between them is a
soft curve. With more offset it turns little by little into two rounded corners. Set `pinch.rope` to `false`
to run the wires in `pinch.lines` lanes. A clip is two round ends with a bar between them;
`clipShape="bar"` makes it a plain round bar. Give `onClipPlace` to let a
person slide the clips: drag, or focus one and use the arrow keys. **Home** or a double click puts it
back. Keep the place that you get for a clip's key, and give it back in `pinch.places`. In a canvas
that zooms, set the CSS variable `--flow-px` to the length of one screen px, so that a clip stays easy
to take.

Pass the last layout as `previous` to keep cards in their current order.
When several positions tie for the fewest crossings, a new sibling follows
the order of `nodes`. In a horizontal graph, later siblings appear below earlier ones.

A node's `w` and `h` are the card alone: cards line up by it and wires arrive at its
middle. Give what hangs below the card, such as a caption or a progress bar, as
`reserve: { bottom: 40 }`. Other cards and wires stay out of that space.

```tsx
import {
  FlowConnectors, SETTLE_MS, layoutFlow, useFlowLayout, useFlowTransition,
} from '@dreamlake/uikit/flow-graph'

function Graph({ cards, edges, states }) {
  // The key holds all that the layout depends on.
  const { layout: target, calm } = useFlowLayout(
    (previous) => layoutFlow({ nodes: cards, edges, previous }),
    JSON.stringify([cards, edges]),
  )
  const layout = useFlowTransition(target, { duration: calm ? SETTLE_MS : undefined })
  return (
    <div style={{ position: 'relative' }}>
      <svg style={{ position: 'absolute', overflow: 'visible' }}>
        <FlowConnectors layout={layout} states={states} />
      </svg>
      {cards.map((c) => <MyCard key={c.id} card={c} rect={layout.nodes[c.id]} />)}
    </div>
  )
}
```

Set `reserve` on a node to keep the space beside its card free, for example for a
log line. In a vertical layout with space reserved under a card, its wires leave
from the side. For cards that a person placed, `moveCards` and
`routeCards` route the wires again without moving the cards.

## Real-world shapes

The same four families compose the standard data-production programs.
`WorkflowThumb` renders each as a faithful, non-interactive shrink of the canvas
(same layout and routes, no ports or pills) — the card-sized twin for galleries and
list rows:

## Props

### `WorkflowCanvas`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `spec` | `WorkflowSpec` | — | The typed workflow spec (stages + nodes + edges). |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | Initial (or host-persisted) layout direction. |
| `onOrientationChange` | `(o: WfOrientation) => void` | — | Fired by the built-in orientation switcher. |
| `statusByNodeId` | `Record<string, WorkflowNodeRunStateValue>` | — | Live per-node run states; absent = plain blueprint. |
| `agentsByNodeId` | `Record<string, AgentInstance[]>` | — | Agent instances fanned under their `uda` node. |
| `selectedId` | `string \| null` | — | Controlled selection. Omit for uncontrolled. |
| `onSelect` | `(id: string \| null) => void` | — | Selection change (also fires on background click). |
| `showControls` | `boolean` | `true` | Show the canvas controls — the legend and the orientation switcher. |
| `showLegend` | `boolean` | `true` | The node-kind / edge-state legend specifically — turn off for small embeds while keeping the switcher. |
| `cable` | `'auto' \| 'named' \| 'off'` | `'auto'` | Which connectors run together as a ribbon. |
| `cableByEdgeId` | `Record<string, string>` | — | Cable name per edge id. Edges with one name run in one ribbon. |
| `stateByEdgeId` | `Record<string, FlowState>` | — | Connector state per edge id, where the states of its two nodes do not tell it. |
| `settle` | `boolean` | `true` | Let a graph that grew arrange its cards again, once, when it rests. |
| `className` | `string` | — | Extra classes on the canvas. |

### `WorkflowThumb`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `spec` | `WorkflowSpec` | — | The workflow spec to shrink to card size. |
| `orientation` | `'vertical' \| 'horizontal'` | `'horizontal'` | Layout direction of the mini-render. |

Both are theme-aware (uikit tone tokens) and load `@dreamlake/uikit/styles.css`
for their colours. `WorkflowSpec`, `WfOrientation`, `AgentInstance`, and
`WorkflowNodeRunStateValue` are exported from `@dreamlake/uikit`.

---

**Next:** [Node Types](reference/workflow-view-node-types.md) is the field-by-field
vocabulary — stage, compute, uda, sampler, control, the artifact type lattice,
and the run states · [Pipeline Graph](reference/pipeline-view-pipeline-graph.md) is the
sibling component this canvas shares its visual language with.

## Cable clips

The canvas forms cables by itself. A clip is the manual way: it groups two or more data edges along a route that you choose. Each wire keeps its ports, lane order and run-state color. Select a clip to inspect its constituent edges. In an editable canvas, use **Cable clips** to select wires and add a clip. Drag its numbered handle, or use the arrow keys while it has focus. **Expand** increases lane spacing. Adjust the checked wires and choose **Update wires** to change membership.

The host supplies `spec.presentation.clips` alongside the graph. Each clip has an ID, ordered `edgeIds`, horizontal-layout coordinates `x` and `y`, and optional `expanded`. Vertical layout swaps the axes. A wire can pass through several clips in declaration order. Pass `onClipsChange` to edit this metadata and save it with the workflow definition. Node dependencies and execution inputs are unchanged by routing edits.
