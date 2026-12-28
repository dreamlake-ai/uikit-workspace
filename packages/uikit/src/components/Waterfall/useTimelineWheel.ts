import { createContext, useLayoutEffect, useRef, useState } from 'react'

const full = { start: 0, end: 1 }
export const TimelineRange = createContext(full)
const clamp = (z: number) => Math.min(64, Math.max(1, z))

/** The surface stays in source coordinates for hit tests. Only mount marks
 * near the viewport. A manual zoom persists as the recording grows. */
export function useTimelineWheel(enabled: boolean, seconds: number, progress: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [manual, setManual] = useState<number>()
  const zoom = manual ?? clamp(seconds / 30)
  const [range, setRange] = useState(() => {
    const start = Math.max(0, Math.min(1 - 1 / zoom, progress - .85 / zoom))
    return { start, end: start + 1 / zoom }
  })
  const control = useRef<{ zoom: (z: number) => void; update: (z: number, at: number) => void } | null>(null)

  useLayoutEffect(() => {
    const viewport = ref.current?.querySelector<HTMLElement>('.wf-window')
    const surface = viewport?.querySelector<HTMLElement>('.wf-surface')
    if (!enabled || !viewport || !surface) return
    let scale = 1, base = 0, gutter = 0, cursor = 0
    const measure = () => {
      surface.style.width = ''
      surface.style.removeProperty('--wf-left')
      gutter = surface.querySelector<HTMLElement>('.wf-head')?.offsetWidth ?? 0
      base = Math.max(0, surface.clientWidth - gutter)
    }
    const publish = () => {
      const width = base * scale
      const start = width ? Math.max(0, (viewport.scrollLeft - 80) / width) : 0
      const end = width ? Math.min(1, (viewport.scrollLeft + base + 80) / width) : 1
      setRange(old => old.start === start && old.end === end ? old : { start, end })
    }
    const apply = (z: number, left: number) => {
      scale = z
      if (z > 1 && base) {
        surface.style.setProperty('--wf-left', gutter + 'px')
        surface.style.width = gutter + base * z + 'px'
      } else {
        surface.style.width = ''
        surface.style.removeProperty('--wf-left')
      }
      viewport.toggleAttribute('data-zoomed', z > 1)
      viewport.scrollLeft = Math.max(0, Math.min(base * (z - 1), left))
      publish()
    }
    const resize = () => {
      const offset = base ? viewport.scrollLeft / base : Math.max(0, cursor * scale - .85)
      measure()
      apply(scale, base * offset)
    }
    const change = (value: number, x: number) => {
      if (!base) measure()
      const z = clamp(value)
      apply(z, (viewport.scrollLeft + x) * z / scale - x)
      setManual(z)
    }
    control.current = {
      zoom: z => change(z, base / 2),
      update(z, at) {
        if (!base) measure()
        const x = at * base * z
        let left = viewport.scrollLeft
        if ((at !== cursor || scale !== z) && (x < left || x > left + base * .95)) {
          left = Math.max(0, Math.min(base * (z - 1), x - base * .85))
        }
        if (scale !== z || left !== viewport.scrollLeft) apply(z, left)
        cursor = at
      },
    }
    const wheel = (e: WheelEvent) => {
      if (e.defaultPrevented) return
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientWidth : 1
      const dx = unit * e.deltaX, dy = unit * e.deltaY
      if (e.ctrlKey || e.altKey) {
        e.preventDefault()
        if (!base) measure()
        if (!base) return
        const x = Math.max(0, e.clientX - surface.getBoundingClientRect().left - gutter - viewport.scrollLeft)
        change(scale * Math.exp(-.003 * (dy || dx)), x)
      } else if (scale > 1 && (e.shiftKey || Math.abs(dx) > Math.abs(dy))) {
        e.preventDefault()
        viewport.scrollLeft += dx || dy
        publish()
      }
    }
    resize()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    observer?.observe(viewport)
    viewport.addEventListener('wheel', wheel, { passive: false })
    viewport.addEventListener('scroll', publish, { passive: true })
    return () => {
      observer?.disconnect()
      viewport.removeEventListener('wheel', wheel)
      viewport.removeEventListener('scroll', publish)
      control.current = null
      surface.style.width = ''
      surface.style.removeProperty('--wf-left')
      viewport.removeAttribute('data-zoomed')
    }
  }, [enabled])
  useLayoutEffect(() => { control.current?.update(zoom, progress) }, [enabled, zoom, progress])
  return { ref, range: enabled ? range : full, zoom, onZoom: (value: number) => control.current?.zoom(value) }
}
