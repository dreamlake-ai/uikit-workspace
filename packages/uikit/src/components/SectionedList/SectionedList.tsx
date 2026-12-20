import { useCallback, useId, type ComponentProps, type ReactNode } from 'react'
import { useHoverSlider } from '../../lib/useHoverSlider'
import { cn } from '../../lib/utils'

/** Presentation only: the caller owns filtering, expansion and row navigation. */
export function SectionedList({
  children,
  className,
  ref,
  rowSelector = '[data-sectioned-list-row]',
  onPointerMove,
  onPointerLeave,
  onFocusCapture,
  onBlurCapture,
  onScrollCapture,
  ...props
}: ComponentProps<'div'> & { rowSelector?: string }) {
  const hover = useHoverSlider<HTMLDivElement>()
  const bind = useCallback(
    (node: HTMLDivElement | null) => {
      hover.ref.current = node
      if (typeof ref === 'function') return ref(node)
      if (ref) ref.current = node
    },
    [ref, hover.ref]
  )
  const row = (target: EventTarget | null) => {
    const found =
      target instanceof Element
        ? target.closest<HTMLElement>(`${rowSelector}, [data-sectioned-list-row]`)
        : null
    return found && hover.ref.current?.contains(found) ? found : null
  }
  return (
    <div
      {...props}
      ref={bind}
      data-sectioned-list=""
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
  ...props
}: Omit<ComponentProps<'section'>, 'title'> & { title: ReactNode }) {
  const label = useId()
  return (
    <section {...props} aria-labelledby={label} className={cn('min-w-0', className)}>
      <h3
        id={label}
        className="m-0 mb-1 px-1.5 font-uikit-mono text-uikit-11 font-medium text-uikit-muted"
      >
        {title}
      </h3>
      {children}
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
