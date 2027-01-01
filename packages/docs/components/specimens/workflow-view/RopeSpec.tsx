import { useState } from 'react'
import { FlowConnectors, Tabs, layoutFlow, type FlowClipPlaces, type FlowClipShape } from '@dreamlake/uikit'
import { FlowFigure } from './FlowFigure'

const PARTS = ['Hood', 'Oven', 'Counter', 'Fridge', 'Sink', 'Window']
const layout = layoutFlow({
  nodes: ['Planner', ...PARTS].map((id) => ({ id, w: 112, h: 32 })),
  edges: PARTS.map((to) => ({ id: to, from: 'Planner', to })),
  layerGap: 340,
})

// Slide a clip. The host keeps its place.
export const RopeSpec = () => {
  const [shape, setShape] = useState<FlowClipShape>('dumbbell')
  const [places, setPlaces] = useState<FlowClipPlaces>({})
  return (
    <div style={{ width: '100%' }}>
      <Tabs
        variant="segment" value={shape} onChange={(v) => setShape(v as FlowClipShape)}
        tabs={(['dumbbell', 'bar'] as const).map((value) => ({ value, label: value }))}
      />
      <div style={{ marginTop: 12 }}>
        <FlowFigure nodes={layout.nodes} bounds={layout.bounds} label="A planner and its six parts">
          <FlowConnectors
            layout={layout} states={{ Sink: 'running' }} clipShape={shape} pinch={{ places }}
            onClipPlace={(key, at) => setPlaces(({ [key]: _, ...rest }) => (at === null ? rest : { ...rest, [key]: at }))}
          />
        </FlowFigure>
      </div>
    </div>
  )
}
