import { List, LayoutGrid } from 'lucide-react'
import { Tabs } from '../Tabs'
type ChartViewMode = 'row' | 'grid'

/** The list-header switch between a row (list) view and a grid view: the kit's
 *  segment `Tabs` with a glyph per side. Dash's chart list and the project
 *  browser's gutter both use it. */
export function ViewModeSwitch({
  value,
  onChange,
  rowLabel = 'Row view',
  gridLabel = 'Grid view',
}: {
  value: ChartViewMode
  onChange: (v: ChartViewMode) => void
  /** Name and tooltip of the row side; a file list calls it "List view". */
  rowLabel?: string
  gridLabel?: string
}) {
  return (
    <Tabs
      variant="segment"
      value={value}
      onChange={(v) => onChange(v as ChartViewMode)}
      tabs={[
        { value: 'row', label: <List size="1em" strokeWidth={2} />, title: rowLabel },
        { value: 'grid', label: <LayoutGrid size="1em" strokeWidth={2} />, title: gridLabel },
      ]}
    />
  )
}
