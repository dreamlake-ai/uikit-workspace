import { useState } from 'react'
import { FLOW_STATES, FlowConnectors, FlowLegend, layoutFlow, type FlowState } from '@dreamlake/uikit'
import { PLAIN, PLAIN_STATES } from './complex'
import { FlowFigure } from './FlowFigure'

const layout = layoutFlow(PLAIN)

// Click a wire to give it the next state. The new state runs along the wire.
export const WireStatesSpec = () => {
  const [states, setStates] = useState<Record<string, FlowState>>(PLAIN_STATES)
  const next = (s: FlowState) => FLOW_STATES[(FLOW_STATES.indexOf(s) + 1) % FLOW_STATES.length]
  return (
    <div style={{ width: '100%' }}>
      <FlowLegend />
      <div style={{ marginTop: 16 }}>
        <FlowFigure nodes={layout.nodes} bounds={layout.bounds} label="The build graph during a run">
          <FlowConnectors
            layout={layout} states={states}
            onWireClick={(id) => setStates((old) => ({ ...old, [id]: next(old[id]) }))}
          />
        </FlowFigure>
      </div>
    </div>
  )
}
