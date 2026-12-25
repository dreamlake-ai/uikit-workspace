import { useId, type ComponentProps, type ReactNode } from 'react'
import { useHoverSlider } from '../../lib/useHoverSlider'
import { cn } from '../../lib/utils'
import { useComposedRef } from '../../lib/useModalPresence'

/** Presentation only: the caller owns filtering, expansion and row navigation. */
export function SectionedList({
  children,
  className,
  ref,
  rowSelector,
  onPointerMove,
  onPointerLeave,
  onFocusCapture,
  onBlurCapture,
  onScrollCapture,
  ...props
}: ComponentProps<'div'> & { rowSelector?: string }) {
  // Without a selector of its own, the list tracks `CollectionRow`s directly:
  // no wrapper or marker, and the row's own hover fill steps aside.
  const collectionRows = rowSelector === undefined
  const selector = rowSelector ?? '[data-collection-item]'
  const hover = useHoverSlider<HTMLDivElement>()
  const bind = useComposedRef(hover.ref, ref)
  const row = (target: EventTarget | null) => {
    const found =
      target instanceof Element
        ? target.closest<HTMLElement>(`${selector}, [data-sectioned-list-row]`)
        : null
    return found && hover.ref.current?.contains(found) ? found : null
  }
  return (
    <div
      {...props}
      ref={bind}
      data-sectioned-list=""
      data-collection-hover={collectionRows ? '' : undefined}
      className={cn('relative isolate flex min-h-0 min-w-0 flex-col gap-3', className)}
      onPointerMove={(event) => {
        onPointerMove?.(event)
        if (!event.defaultPrevented)
          hover.track(event.pointerType === 'touch' ? null : row(event.target))
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        hover.track(null)
      }}
      onFocusCapture={(event) => {
        onFocusCapture?.(event)
        if (!event.defaultPrevented) hover.track(row(event.target))
      }}
      onBlurCapture={(event) => {
        onBlurCapture?.(event)
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hover.track(null)
      }}
      onScrollCapture={(event) => {
        onScrollCapture?.(event)
        hover.track(null)
      }}
    >
      {hover.slider}
      {children}
    </div>
  )
}

export function ListSection({
  title,
  children,
  className,
  end,
  footer,
  ...props
}: Omit<ComponentProps<'section'>, 'title'> & {
  title: ReactNode
  /** Trailing header slot: a count or one section action. */
  end?: ReactNode
  /** Below the rows: a status, retry or load-more control. */
  footer?: ReactNode
}) {
  const label = useId()
  const heading = (
    <h3
      id={label}
      className="m-0 mb-1 px-1.5 font-uikit-mono text-uikit-11 font-medium text-uikit-muted"
    >
      {title}
    </h3>
  )
  return (
    <section {...props} aria-labelledby={label} className={cn('min-w-0', className)}>
      {end ? (
        <div className="flex items-center justify-between gap-2">
          {heading}
          <span className="mb-1 px-1.5 text-uikit-11 text-uikit-muted">{end}</span>
        </div>
      ) : (
        heading
      )}
      {children}
      {footer}
    </section>
  )
}

/** A normal action row: pointer, keyboard and external cursor overlays use the same target. */
export function ListShowMore({
  children = 'Show more',
  className,
  ...props
}: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      data-sectioned-list-row=""
      className={cn(
        'flex min-h-8 w-full items-center rounded-lg px-1.5 text-left text-uikit-12 text-uikit-muted hover:text-uikit-ink focus-visible:outline-2 focus-visible:outline-uikit-accent disabled:opacity-50',
        className
      )}
    >
      {children}
    </button>
  )
}
