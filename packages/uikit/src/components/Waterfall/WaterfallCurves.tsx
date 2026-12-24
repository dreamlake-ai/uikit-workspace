import { useCallback, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { NumberPairHead } from '../NumberPair'
import { TreeSearchBar } from '../TreeView/TreeSearchBar'
import { useTopicPrefix } from './hooks/useTopicPrefix'
import { SignalTreeRow } from './SignalTreeRow'
import { useWaterfallTree } from './hooks/useWaterfallTree'
import { signalTree, defaultExpanded, projectSignals, matchSignalNode } from './signalTree'
import { sharedTopicPath, type WaterfallGroup, type WaterfallSignal } from './signals'
import { WaterfallPanel, safeDuration, type WaterfallTimeProps } from './WaterfallPanel'

export interface WaterfallCurvesProps extends WaterfallTimeProps {
  signals: readonly WaterfallSignal[]
  groups?: readonly WaterfallGroup[]
  readings?: boolean
  tall?: boolean
  searchable?: boolean
  /** Keep query, axis selection and open branches while the view is away. */
  hidden?: boolean
  className?: string
  'aria-label'?: string
}

const noGroups: readonly WaterfallGroup[] = []

/** Search and compare measured and commanded samples, with no transport or phase controls. */
export function WaterfallCurves({
  signals,
  groups = noGroups,
  readings = true,
  tall = false,
  searchable = true,
  hidden = false,
  ...panel
}: WaterfallCurvesProps) {
  const search = useRef<HTMLInputElement>(null)
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const chooseAxis = useCallback(
    (id: string, key: string) => setChosen((before) => ({ ...before, [id]: key })),
    []
  )
  const prefix = useMemo(() => sharedTopicPath(signals), [signals])
  const nodes = useMemo(
    () => (hidden ? [] : signalTree(signals, groups)),
    [hidden, signals, groups]
  )
  const {
    visibleData: rows,
    expandedItems,
    toggleItem,
    renderLabel,
    hasActiveSearch,
    searchProps,
  } = useWaterfallTree({
    data: nodes,
    searchable,
    defaultExpanded,
    matchItem: matchSignalNode,
    project: projectSignals,
  })
  const last = useMemo(() => new Set(rows.filter((n) => n.isLast).map((n) => n.id)), [rows])
  const { windowRef, revealed } = useTopicPrefix(prefix, hidden || !rows.length)
  if (hidden) return null
  const { isRegexValid, searchResultsCount, searchQuery, setSearchQuery } = searchProps
  const summary = !isRegexValid
    ? 'Invalid pattern'
    : hasActiveSearch
      ? searchResultsCount + (searchResultsCount === 1 ? ' match' : ' matches')
      : 'Signals'
  const header = (
    <div className="wf-column wf-head" data-waterfall-entries="">
      {searchable ? (
        <div
          className="wf-search"
          onKeyDown={(e) => {
            if (e.key === 'Escape' && searchQuery) {
              e.preventDefault()
              e.stopPropagation()
              setSearchQuery('')
            }
          }}
        >
          <TreeSearchBar
            {...searchProps}
            inputRef={search}
            inputLabel="Search topics"
            className="wf-query"
            showResultCount={false}
          />
          {searchQuery && (
            <span className="wf-match" role="status">
              {summary}
            </span>
          )}
          {searchQuery && (
            <button
              className="wf-tool"
              type="button"
              aria-label="Clear filter"
              onClick={() => {
                search.current?.focus()
                setSearchQuery('')
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      ) : (
        <span className="wf-prefix" title={summary}>
          {summary}
        </span>
      )}
      {readings && <NumberPairHead label="" variant="insert" />}
    </div>
  )
  return (
    <WaterfallPanel
      {...panel}
      windowRef={windowRef}
      view="curves"
      tall={tall}
      readings={readings}
      header={header}
      empty={!rows.length}
    >
      {(at) =>
        rows.length ? (
          <>
            {revealed && (
              <div className="wf-prefix-row" data-waterfall-prefix="">
                <span className="wf-column wf-prefix" title={prefix}>
                  {prefix}
                </span>
              </div>
            )}
            {rows.map((node) => (
              <SignalTreeRow
                key={node.id}
                node={node}
                last={last}
                expanded={expandedItems.has(node.id)}
                toggle={toggleItem}
                highlight={renderLabel}
                at={at}
                duration={safeDuration(panel.duration) || 1}
                readings={readings}
                selection={node.kind !== 'group' ? chosen[node.row.id] : undefined}
                onAxis={chooseAxis}
              />
            ))}
          </>
        ) : (
          <div className="wf-empty" role="status">
            {hasActiveSearch
              ? isRegexValid
                ? 'No matching signals'
                : 'Check your regular expression'
              : 'No samples'}
          </div>
        )
      }
    </WaterfallPanel>
  )
}
