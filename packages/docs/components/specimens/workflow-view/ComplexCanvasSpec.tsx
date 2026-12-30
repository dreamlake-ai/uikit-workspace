import { WorkflowCanvas } from '@dreamlake/uikit'
import { FLEET, FLEET_STATUS } from './complex'

// Six sensors, three reviewers, four release checks and two inputs that skip
// ahead to `publish`. Click a ribbon to spread its wires.
export const ComplexCanvasSpec = () => (
  <div style={{ position: 'relative', height: 960, width: '100%' }}>
    <WorkflowCanvas spec={FLEET} orientation="vertical" statusByNodeId={FLEET_STATUS} showLegend={false} />
  </div>
)
