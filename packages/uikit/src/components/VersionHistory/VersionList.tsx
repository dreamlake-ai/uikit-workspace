import type { ReactNode } from 'react'
import { Button } from '../Button'

export interface VersionListEntry {
  id: string
  title: string
  detail?: ReactNode
  summary?: string
}

export interface VersionListProps {
  label: string
  entries: readonly VersionListEntry[]
  selectedId?: string | null
  onSelect: (id: string) => void
}

/** A controlled list of saved versions. Consumers provide labels and ordering. */
export function VersionList({ label, entries, selectedId, onSelect }: VersionListProps) {
  return (
    <div role="group" aria-label={label} className="grid gap-2">
      {entries.map((entry) => (
        <Button
          key={entry.id}
          type="button"
          variant="action"
          aria-pressed={entry.id === selectedId}
          onClick={() => onSelect(entry.id)}
          className="flex min-w-0 flex-col items-start border border-uikit-faint py-2 text-left whitespace-normal aria-pressed:bg-uikit-accent-soft"
          style={{ overflowWrap: 'anywhere' }}
        >
          <strong>{entry.title}</strong>
          {entry.summary && <span className="whitespace-pre-wrap">{entry.summary}</span>}
          {entry.detail && <small className="text-uikit-muted">{entry.detail}</small>}
        </Button>
      ))}
    </div>
  )
}
