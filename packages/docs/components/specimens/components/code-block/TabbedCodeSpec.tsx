import { CodeBlock, TabbedContainer } from '@dreamlake/uikit'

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
  return (
    <TabbedContainer
      aria-label="Code examples"
      contentClassName="p-0!"
      keepMounted={false}
      items={samples.map(({ value, label, filename, code }) => ({
        value,
        label,
        children: (
          <CodeBlock
            value={code}
            filename={filename}
            showLang={false}
            minHeight={96}
            wrap
            className="rounded-none border-0"
          />
        ),
      }))}
    />
  )
}
