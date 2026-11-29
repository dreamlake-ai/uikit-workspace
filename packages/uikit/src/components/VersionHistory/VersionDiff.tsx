export interface VersionDiffPart {
  kind: 'same' | 'added' | 'removed'
  text: string
}

/** Render ordered text diff parts computed by the consumer. */
export function VersionDiff({
  parts,
  label = 'Text changes',
}: {
  parts: readonly VersionDiffPart[]
  label?: string
}) {
  return (
    <div
      aria-label={label}
      style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', font: 'inherit', lineHeight: 1.7 }}
    >
      {parts.map((part, index) => {
        if (part.kind === 'removed') {
          return (
            <del
              key={index}
              style={{ color: '#c45050', background: 'color-mix(in srgb,#c45050 10%,transparent)' }}
            >
              {part.text}
            </del>
          )
        }
        if (part.kind === 'added') {
          return (
            <ins
              key={index}
              style={{
                color: '#26834a',
                background: 'color-mix(in srgb,#26834a 10%,transparent)',
                textDecoration: 'none',
              }}
            >
              {part.text}
            </ins>
          )
        }
        return <span key={index}>{part.text}</span>
      })}
    </div>
  )
}
