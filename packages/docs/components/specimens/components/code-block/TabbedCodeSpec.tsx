import { useState } from 'react'
import { CodeBlock, Tabs } from '@dreamlake/uikit'

const samples = [
  {
    value: 'shell',
    label: 'Shell',
    filename: 'setup.sh',
    code: 'dl bundle add "dreamlake/bundle-example@v1.0.0#arm"',
  },
  {
    value: 'python',
    label: 'Python',
    filename: 'load_arm.py',
    code: 'from bundle_example import load_model\n\nmodel = load_model()',
  },
]

export function TabbedCodeSpec() {
  const [active, setActive] = useState('shell')
  const sample = samples.find(({ value }) => value === active) ?? samples[0]!

  return (
    <div className="min-w-0 w-full">
      <Tabs
        tabs={samples}
        value={active}
        onChange={setActive}
        size="sm"
        indicatorHeight={2}
      />
      <div role="tabpanel" aria-label={sample.label}>
        <CodeBlock
          value={sample.code}
          filename={sample.filename}
          showLang={false}
          minHeight={96}
          wrap
        />
      </div>
    </div>
  )
}
