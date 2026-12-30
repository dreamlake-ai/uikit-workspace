import { useMemo, useState } from 'react'
import { FlowConnectors, Tabs, layoutFlow, useFlowTransition, type CableMode } from '@dreamlake/uikit'
import { PLAIN } from './complex'
import { FlowFigure } from './FlowFigure'

const MODES: CableMode[] = ['auto', 'named', 'off']

export const CableModesSpec = () => {
  const [cable, setCable] = useState<CableMode>('auto')
  const [expanded, setExpanded] = useState<string[]>([])
  const target = useMemo(() => layoutFlow({ ...PLAIN, cable, expanded }), [cable, expanded])
  const layout = useFlowTransition(target)
  return (
    <div style={{ width: '100%' }}>
      <Tabs
        variant="segment" value={cable} onChange={(v) => setCable(v as CableMode)}
        tabs={MODES.map((value) => ({ value, label: value }))}
      />
      <div style={{ marginTop: 12 }}>
        <FlowFigure nodes={layout.nodes} bounds={layout.bounds} label={`The build graph with cable mode ${cable}`}>
          <FlowConnectors
            layout={layout}
            onCableClick={(id) => setExpanded((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]))}
          />
        </FlowFigure>
      </div>
    </div>
  )
}
