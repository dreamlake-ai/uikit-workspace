import { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Button, WorkflowCanvas } from '@dreamlake/uikit'
import { GROWTH_STEPS, growth } from './complex'

// The spec gets new nodes while the workflow runs. Cards that are on screen
// keep their order; new connectors draw in from their source.
export const GrowingCanvasSpec = () => {
  const [step, setStep] = useState(6)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])
  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => setStep((s) => (s >= GROWTH_STEPS ? 1 : s + 1)), step >= GROWTH_STEPS ? 4000 : 1300)
    return () => clearTimeout(t)
  }, [playing, step])
  const { spec, status } = useMemo(() => growth(step), [step])
  return (
    <div style={{ position: 'relative', height: 560, width: '100%' }}>
      <WorkflowCanvas spec={spec} orientation="horizontal" statusByNodeId={status} showLegend={false} layoutKey="growing" />
      <div style={{ position: 'absolute', left: 12, top: 12 }}>
        <Button size="sm" variant="ghost" onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={13} /> : <Play size={13} />}
          {playing ? 'Pause' : 'Play'}
        </Button>
      </div>
    </div>
  )
}
