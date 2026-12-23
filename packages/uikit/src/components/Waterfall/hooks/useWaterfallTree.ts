import { useCallback, useMemo, useState, type SetStateAction } from 'react'
import { useTreeSearch, useTreeState, type TreeSearchOptions } from '../../TreeView/hooks'
import type { TreeDataItem } from '../../TreeView/types'

interface TreeOptions<T extends TreeDataItem> {
  data: T[]
  searchable?: boolean
  defaultExpanded?: (item: T) => boolean
  matchItem?: (item: T, options: TreeSearchOptions) => boolean
  /** Apply domain-specific visibility before computing tree guides and ancestors. */
  project?: (data: T[], hits: T[] | null, matchingIds: ReadonlySet<string>) => T[]
}

const open = () => true
const empty = new Map<string, boolean>()

/** Events and samples share one set of expansion and search rules. Store
 * choices by id so a stream can supply new rows without resetting the tree. */
export function useWaterfallTree<T extends TreeDataItem>({
  data,
  searchable = true,
  defaultExpanded = open,
  matchItem,
  project,
}: TreeOptions<T>) {
  const [searchQuery, setQuery] = useState('')
  const [isCaseSensitive, setCaseSensitive] = useState(false)
  const [isRegex, setRegex] = useState(false)
  const [choices, setChoices] = useState(empty)
  const [temporary, setTemporary] = useState(empty)
  const query = isRegex ? searchQuery : searchQuery.trim()
  const {
    filteredData,
    matchingIds,
    hasActiveSearch,
    isRegexValid,
    searchResultsCount,
    renderLabel,
  } = useTreeSearch({
    data,
    searchQuery: searchable ? query : '',
    isCaseSensitive,
    isRegex,
    matchItem,
  })

  const rows = useMemo(
    () =>
      project ? project(data, hasActiveSearch ? filteredData : null, matchingIds) : filteredData,
    [project, data, hasActiveSearch, filteredData, matchingIds]
  )
  const expandedItems = useMemo(() => {
    // Reveal only paths to actual matches. A matching vector can still be folded.
    const reveal = new Set<string>()
    if (hasActiveSearch) {
      for (const { parentId } of filteredData) if (parentId != null) reveal.add(parentId)
    }
    const expanded = new Set<string>()
    for (const item of rows) {
      const saved = choices.get(item.id) ?? defaultExpanded(item)
      const show = hasActiveSearch
        ? (temporary.get(item.id) ?? (reveal.has(item.id) || saved))
        : saved
      if (show) expanded.add(item.id)
    }
    return expanded
  }, [rows, filteredData, hasActiveSearch, choices, temporary, defaultExpanded])

  const onToggleItem = useCallback(
    (id: string) => {
      const update = hasActiveSearch ? setTemporary : setChoices
      update((old) => new Map(old).set(id, !expandedItems.has(id)))
    },
    [expandedItems, hasActiveSearch]
  )

  const tree = useTreeState({ data: rows, expandedItems, onToggleItem })
  return {
    ...tree,
    hasActiveSearch,
    renderLabel,
    searchProps: {
      searchQuery,
      setSearchQuery: (next: string) => {
        setTemporary(empty)
        setQuery(next)
      },
      isCaseSensitive,
      setIsCaseSensitive: (next: SetStateAction<boolean>) => {
        setTemporary(empty)
        setCaseSensitive(next)
      },
      isRegex,
      setIsRegex: (next: SetStateAction<boolean>) => {
        setTemporary(empty)
        setRegex(next)
      },
      isRegexValid,
      searchResultsCount,
    },
  }
}
