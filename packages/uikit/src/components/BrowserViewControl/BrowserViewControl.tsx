import { useEffect, useLayoutEffect, useRef } from 'react'
import { Button } from '../Button'
import { SlideToggle } from '../SlideToggle'
import { ToggleButton, ToggleButtons } from '../Toggle'
import { Columns3, List, Maximize2, Minimize2 } from 'lucide-react'
import { BROWSER_TILE_SIZES, browserTileChoice } from './browserTileSizes'

/** Stored choice: 0 is automatic, 1 is List, and 2–12 fixes the grid density.
 * The first displayed grid choice (1) means automatic, not a one-column grid. */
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
  const control = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef(false)
  const changeColumns = (next: number) => {
    restoreFocus.current =
      list !== (next === 1) && !!control.current?.contains(document.activeElement)
    onColumnsChange(next)
  }
  useLayoutEffect(() => {
    if (!restoreFocus.current) return
    restoreFocus.current = false
    control.current
      ?.querySelector<HTMLButtonElement>(
        list ? '.uikit-slide-toggle' : 'button[aria-pressed="true"]'
      )
      ?.focus({ preventScroll: true })
  }, [list])
  const fullscreenLabel = fullscreen ? 'Exit full screen' : 'Full screen'

  return (
    <div
      ref={control}
      className="ml-auto inline-flex min-w-0 items-center justify-end gap-1"
      data-browser-view-control=""
    >
      {list ? (
        <SlideToggle
          on
          aria-pressed={false}
          onToggle={() => changeColumns(lastGrid.current)}
          label="Grid view"
          title="Switch to grid view"
          left={{ node: tileSizes ? 'grid' : 'auto', w: 28, fontSize: 9 }}
          right={{ node: <List size={12} aria-hidden="true" />, w: 20 }}
          onColor="#23aaff"
          offColor="#23aaff"
        />
      ) : (
        <ToggleButtons
          variant="panel"
          size="sm"
          role="group"
          aria-label={tileSizes ? 'Preview size' : 'Browser columns'}
          value={String(tileSizes ? browserTileChoice(columns) : columns)}
          onValueChange={(value) => changeColumns(Number(value))}
          className={tileSizes ? 'shrink-0' : 'min-w-0 overflow-x-auto'}
        >
          <ToggleButton value="1" icon aria-label="List view" title="Switch to list view">
            <List size={12} aria-hidden="true" />
          </ToggleButton>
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
      {onFullscreenChange && (
        <Button
          variant="action"
          size="sm"
          icon
          aria-label={fullscreenLabel}
          title={fullscreenLabel}
          aria-pressed={!!fullscreen}
          onClick={() => onFullscreenChange(!fullscreen)}
          className="size-6 shrink-0"
        >
          {fullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
        </Button>
      )}
    </div>
  )
}
