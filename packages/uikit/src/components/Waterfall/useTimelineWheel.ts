import { useEffect, useRef } from 'react'

/** Grow the actual seek surface. Ruler, phases, marks and pointer hit tests
 * keep their original source coordinates and the transport clock never seeks. */
export function useTimelineWheel(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const panel = ref.current
    const viewport = panel?.querySelector<HTMLElement>('.wf-window')
    const surface = viewport?.querySelector<HTMLElement>('.wf-surface')
    if (!enabled || !viewport || !surface) return
    let scale = 1
    const resize = () => {
      surface.style.width = ''
      surface.style.removeProperty('--wf-left')
      const base = surface.clientWidth
      const gutter = surface.querySelector<HTMLElement>('.wf-head')?.offsetWidth ?? 0
      if (scale > 1) {
        surface.style.setProperty('--wf-left', gutter+'px')
        surface.style.width = gutter+(base-gutter)*scale+'px'
      }
      viewport.toggleAttribute('data-zoomed', scale > 1)
    }
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    observer?.observe(viewport)
    function wheel(e: WheelEvent) {
      if (!viewport || !surface || e.defaultPrevented) return
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientWidth : 1
      const dx = unit * e.deltaX, dy = unit * e.deltaY
      if (e.ctrlKey || e.altKey) {
        e.preventDefault()
        const gutter = surface.querySelector<HTMLElement>('.wf-head')?.offsetWidth ?? 0
        const width = surface.clientWidth - gutter
        if (width <= 0) return
        const x = Math.max(0, e.clientX - surface.getBoundingClientRect().left - gutter - viewport.scrollLeft)
        const fraction = (viewport.scrollLeft + x) / width
        scale = Math.max(1, Math.min(64, scale * Math.exp(-.003 * (dy || dx))))
        resize()
        viewport.scrollLeft = fraction * (surface.clientWidth - gutter) - x
      } else if (scale > 1 && (e.shiftKey || Math.abs(dx) > Math.abs(dy))) {
        e.preventDefault()
        viewport.scrollLeft += dx || dy
      }
    }
    viewport.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer?.disconnect()
      viewport.removeEventListener('wheel', wheel)
      scale = 1
      resize()
    }
  }, [enabled])
  return ref
}
