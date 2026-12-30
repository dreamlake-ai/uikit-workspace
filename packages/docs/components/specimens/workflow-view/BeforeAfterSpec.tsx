import { FlowConnectors, layoutFlow } from '@dreamlake/uikit'
import { BEFORE } from './before'
import { PLAIN } from './complex'
import { FlowFigure } from './FlowFigure'

const cards = PLAIN.nodes.map((n) => ({ ...n, w: 156, h: 72 }))
const after = layoutFlow({ nodes: cards, edges: PLAIN.edges })

export const BeforeAfterSpec = () => (
  <div style={{ display: 'grid', gap: 16, width: '100%' }}>
    <figure style={{ margin: 0 }}>
      <figcaption className="mb-2 text-sm text-uikit-muted">Before: each edge looks for its own way</figcaption>
      <FlowFigure nodes={BEFORE.nodes} bounds={BEFORE.bounds} label="The build graph with the earlier layout">
        <marker id="before-arrow" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={7} markerHeight={7} orient="auto">
          <path d="M1 1 L7 4 L1 7" fill="none" stroke="var(--color-uikit-edge-idle)" strokeWidth={1.4} />
        </marker>
        {BEFORE.paths.map((d, i) => (
          <path
            key={i} d={d} fill="none" stroke="var(--color-uikit-edge-idle)" strokeWidth={1.4}
            markerEnd="url(#before-arrow)"
          />
        ))}
      </FlowFigure>
    </figure>
    <figure style={{ margin: 0 }}>
      <figcaption className="mb-2 text-sm text-uikit-muted">After: all edges are placed together</figcaption>
      <FlowFigure nodes={after.nodes} bounds={after.bounds} label="The same build graph with layoutFlow">
        <FlowConnectors layout={after} />
      </FlowFigure>
    </figure>
  </div>
)
