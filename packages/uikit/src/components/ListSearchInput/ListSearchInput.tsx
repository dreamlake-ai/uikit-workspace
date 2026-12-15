import { useRef, type RefObject, type KeyboardEventHandler } from 'react'
import { cn } from '../../lib/utils'

export interface SearchFilter {
  label: string
  /** Render a hashtag badge. Supply the name without the hash. */
  tag?: boolean
  onRemove: () => void
}

export interface ListSearchInputProps {
  query: string
  onQuery: (query: string) => void
  placeholder?: string
  searchRef?: RefObject<HTMLInputElement | null>
  /** Ink underline while the field is active or holds a query. The input never becomes a badge. */
  strongUnderline?: boolean
  /** Active filter. Omit for the unfiltered state. */
  filter?: SearchFilter
  /** Ordered chips; Backspace removes the last (nearest the input). */
  filters?: SearchFilter[]
  /** The host renders content immediately before the search field, such as a filter row. */
  hasLeadingContent?: boolean
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
  className?: string
}

export function ListSearchInput({
  query,
  onQuery,
  placeholder = 'search',
  searchRef,
  strongUnderline = false,
  filter,
  filters,
  hasLeadingContent = false,
  onKeyDown,
  className,
}: ListSearchInputProps) {
  const ownRef = useRef<HTMLInputElement>(null)
  const inputRef = searchRef ?? ownRef
  const chips = filters ?? (filter ? [filter] : [])
  const removeFilter = (chip: SearchFilter) => {
    chip.onRemove()
    inputRef.current?.focus()
  }
  return (
    <div
      className={cn('uikit-list-search', className)}
      data-tag-filters={chips.some((chip) => chip.tag) || undefined}
      data-strong={strongUnderline || undefined}
      data-has-query={query.length > 0 || undefined}
    >
      {chips.map((chip, index) => (
        <span
          key={`${chip.label}:${index}`}
          className="uikit-search-filter"
          data-tag={chip.tag || undefined}
        >
          {chip.tag ? (
            <span className="uikit-search-tag-label" title={`#${chip.label}`}>
              <span aria-hidden="true">#</span>
              {chip.label}
            </span>
          ) : (
            chip.label
          )}
          <button
            type="button"
            aria-label={`Remove ${chip.tag ? '#' : ''}${chip.label} filter`}
            onClick={() => removeFilter(chip)}
            className="uikit-search-filter-remove"
          >
            <span aria-hidden="true">×</span>
          </button>
        </span>
      ))}
      {(hasLeadingContent || chips.length > 0) && (
        <span aria-hidden="true" data-search-separator className="uikit-search-separator">
          /
        </span>
      )}
      <input
        ref={inputRef}
        type="search"
        autoComplete="off"
        data-1p-ignore
        data-lpignore="true"
        data-form-type="other"
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        className="uikit-search-input"
        data-has-query={query.length > 0 || undefined}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.defaultPrevented || event.nativeEvent.isComposing) return
          if (
            event.key === 'Backspace' &&
            chips.length > 0 &&
            event.currentTarget.selectionStart === 0 &&
            event.currentTarget.selectionEnd === 0 &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey
          ) {
            event.preventDefault()
            removeFilter(chips[chips.length - 1])
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            event.currentTarget.blur()
          }
        }}
      />
    </div>
  )
}
