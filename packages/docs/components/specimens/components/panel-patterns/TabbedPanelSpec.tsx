import { useState } from 'react'
import { Button, TabbedContainer } from '@dreamlake/uikit'

export function TabbedPanelSpec() {
  const [count, setCount] = useState(0)
  return (
    <TabbedContainer
      aria-label="Sample scene views"
      items={[
        {
          value: 'details',
          label: 'Details',
          children: <div className="p-3 text-uikit-13">A made-up scene with three objects.</div>,
        },
        {
          value: 'notes',
          label: 'Notes',
          actions: (
            <Button variant="ghost" size="sm" onClick={() => setCount((n) => n + 1)}>
              Add line
            </Button>
          ),
          children: <div className="p-3 text-uikit-13">Lines added: {count}</div>,
        },
      ]}
    />
  )
}
