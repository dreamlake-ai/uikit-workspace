import { useState } from 'react'
import { cn } from '../../lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip'

/** The ghost icon-button look shared by a list header's controls: 24px square,
 *  muted at rest, ink with a soft fill on hover. */
export const GHOST_ICON_BUTTON = cn(
  'inline-flex h-6 w-6 items-center justify-center rounded-[5px] shrink-0',
  'appearance-none border-0 bg-transparent cursor-pointer',
  'text-uikit-muted hover:text-uikit-ink hover:bg-uikit-ink-6',
  'transition-[background,color] duration-[120ms]'
)

export interface FullscreenButtonProps {
  isFullscreen?: boolean
  onClick?: () => void
  className?: string
}

/**
 * The expand / collapse control at the end of a list header (Dash's chart list,
 * the project browser's gutter).
 *
 * The arrowheads are drawn as two `<g>` groups so they push apart on hover and
 * pull in again: lucide's single-path Maximize2 / Minimize2 cannot be animated
 * per half, and this motion is the only one in the header.
 */
export function FullscreenButton({ isFullscreen, onClick, className }: FullscreenButtonProps) {
  const [hover, setHover] = useState(false)
  const shift = hover ? 1.8 : 0
  const tween = (x: number, y: number) => ({
    transform: `translate(${x}px, ${y}px)`,
    transition: 'transform 280ms cubic-bezier(.34,1.56,.64,1)',
  })
  const label = isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
  return (
    <Tooltip side="top">
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          aria-label={label}
          aria-pressed={!!isFullscreen}
          className={cn(GHOST_ICON_BUTTON, className)}
        >
          <svg
            width={11}
            height={11}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ overflow: 'visible' }}
            aria-hidden="true"
          >
            {isFullscreen ? (
              <>
                <g style={tween(-shift, shift)}>
                  <polyline points="20 10 14 10 14 4" />
                  <line x1="14" y1="10" x2="21" y2="3" />
                </g>
                <g style={tween(shift, -shift)}>
                  <polyline points="4 14 10 14 10 20" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </g>
              </>
            ) : (
              <>
                <g style={tween(shift, -shift)}>
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                </g>
                <g style={tween(-shift, shift)}>
                  <polyline points="9 21 3 21 3 15" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </g>
              </>
            )}
          </svg>
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
