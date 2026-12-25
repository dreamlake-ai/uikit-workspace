import { useEffect, useRef } from 'react'
import { FullscreenButton } from '../FullscreenButton'
import { ToggleButton, ToggleButtons } from '../Toggle'
import { Columns3 } from 'lucide-react'
import { BROWSER_TILE_SIZES, browserTileChoice } from './browserTileSizes'
import { ViewModeSwitch } from './ViewModeSwitch'

/** Stored choice: 0 is automatic, 1 is List, and 2–12 fixes the grid density.
 * The first displayed grid choice (1) means automatic, not a one-column grid.
 *
 * The control is the cluster Dash's list header uses: the density choices (in
 * grid mode only), the list/grid segment, and the animated fullscreen button. */
export function BrowserViewControl({
  columns,
  onColumnsChange,
  maxColumns = 4,
  tileSizes = false,
  fullscreen,
  onFullscreenChange,
}: {
  columns: number
  onColumnsChange: (columns: number) => void
  maxColumns?: number
  tileSizes?: boolean
  fullscreen?: boolean
  onFullscreenChange?: (fullscreen: boolean) => void
}) {
  const lastGrid = useRef(tileSizes ? -2 : 0)
  useEffect(() => {
    if (columns !== 1) lastGrid.current = columns
  }, [columns])
  const limit = Math.min(12, Math.max(2, Math.floor(maxColumns) || 4))
  const choices = Array.from({ length: limit - 1 }, (_, index) => index + 2)
  if (Number.isInteger(columns) && columns > limit && columns <= 12) choices.push(columns)
  const list = columns === 1

  return (
    <div
      className="ml-auto inline-flex min-w-0 items-center justify-end gap-1"
      data-browser-view-control=""
    >
      {!list && (
        <ToggleButtons
          variant="panel"
          size="sm"
          role="group"
          aria-label={tileSizes ? 'Preview size' : 'Browser columns'}
          value={String(tileSizes ? browserTileChoice(columns) : columns)}
          onValueChange={(value) => onColumnsChange(Number(value))}
          className={tileSizes ? 'shrink-0' : 'min-w-0 overflow-x-auto'}
        >
          {tileSizes ? (
            BROWSER_TILE_SIZES.map((size) => (
              <ToggleButton
                key={size.value}
                value={String(size.value)}
                aria-label={`${size.name} previews`}
                title={`${size.name} previews`}
                className="px-1.5"
              >
                {size.label}
              </ToggleButton>
            ))
          ) : (
            <>
              <ToggleButton
                value="0"
                aria-label="Auto columns"
                title="1 · auto columns"
                className="px-1.5"
              >
                {columns === 0 ? <Columns3 size={12} aria-hidden="true" /> : '1'}
              </ToggleButton>
              {choices.map((count) => (
                <ToggleButton
                  key={count}
                  value={String(count)}
                  aria-label={`${count} columns`}
                  title={`${count} columns`}
                  className="gap-1 px-1.5"
                >
                  {columns === count && <Columns3 size={12} aria-hidden="true" />}
                  {count}
                </ToggleButton>
              ))}
            </>
          )}
        </ToggleButtons>
      )}
      <ViewModeSwitch
        value={list ? 'row' : 'grid'}
        onChange={(mode) => onColumnsChange(mode === 'row' ? 1 : lastGrid.current)}
        rowLabel="List view"
      />
      {onFullscreenChange && (
        <FullscreenButton
          isFullscreen={!!fullscreen}
          onClick={() => onFullscreenChange(!fullscreen)}
        />
      )}
    </div>
  )
}
