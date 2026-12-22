import { List, LayoutGrid } from 'lucide-react'
import { Tabs } from '../Tabs'
type ChartViewMode = 'row' | 'grid'

export function ViewModeSwitch({
  value,
  onChange,
}: {
  value: ChartViewMode
  onChange: (v: ChartViewMode) => void
}) {
  return (
    <Tabs
      variant="segment"
      value={value}
      onChange={(v) => onChange(v as ChartViewMode)}
      tabs={[
        { value: 'row', label: <List size="1em" strokeWidth={2} />, title: 'Row view' },
        { value: 'grid', label: <LayoutGrid size="1em" strokeWidth={2} />, title: 'Grid view' },
      ]}
    />
  )
}
