import { ChevronDown, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

/** A trailing disclosure can include the topic, leaving any row actions outside it. */
export function TreeDisclosure({
  label,
  expanded,
  onToggle,
  children,
  className,
  iconClassName,
  iconSize = 12,
}: {
  label: string
  expanded: boolean
  onToggle: () => void
  children?: ReactNode
  className?: string
  iconClassName?: string
  iconSize?: number
}) {
  const Icon = expanded ? ChevronDown : ChevronRight
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      aria-expanded={expanded}
      onKeyDownCapture={(event) => {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        event.stopPropagation()
        if ((event.key === 'ArrowRight') !== expanded) onToggle()
      }}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
    >
      {children}
      <Icon size={iconSize} className={iconClassName} aria-hidden />
    </button>
  )
}
