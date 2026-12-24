import { useEffect, useRef } from 'react'
import { ChevronDown, X } from 'lucide-react'

function pathAt(target: EventTarget | null) {
  if (!(target instanceof Element)) return
  const row = target.closest<HTMLElement>('[data-topic-path]')
  if (!row) return
  if (target.closest('.np-target') && row.dataset.commandPath) return row.dataset.commandPath
  return row.dataset.topicPath
}

type Props = {
  path: string | null
  paths: readonly string[]
  onChange: (path: string | null) => void
}

/** Pull at the top of the topic column. Horizontal pans, zoom and plot
 * gestures belong to the page or ruler. Leave normal scrolling alone once open. */
export function TopicPath({ path, paths, onChange }: Props) {
  const button = useRef<HTMLButtonElement>(null)
  const open = path != null
  const fallback = paths[0]
  const current = open && paths.includes(path) ? path : fallback
  useEffect(() => {
    const list = button.current?.closest<HTMLElement>('.wf-window')
    if (!list) return
    if (open) {
      // Deliberate selection only. Scrolling past a row must not change the path.
      const select = (event: Event) => {
        const value = pathAt(event.target)
        if (value) onChange(value)
      }
      list.addEventListener('focusin', select)
      list.addEventListener('click', select)
      return () => {
        list.removeEventListener('focusin', select)
        list.removeEventListener('click', select)
      }
    }

    const atTop = (target: EventTarget | null) =>
      list.scrollTop <= 0 && target instanceof Element && target.closest('.wf-column,.wf-rowhead')
    let amount = 0,
      last = -Infinity
    const wheel = (e: WheelEvent) => {
      if (
        !atTop(e.target) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey ||
        e.deltaY >= 0 ||
        Math.abs(e.deltaX) >= -e.deltaY
      ) {
        amount = 0
        return
      }
      // Trackpads often send many small deltas. A wheel may report lines or pages.
      if (e.timeStamp - last > 180) amount = 0
      last = e.timeStamp
      amount -= e.deltaY * (e.deltaMode === 0 ? 1 : e.deltaMode === 1 ? 16 : list.clientHeight)
      if (e.cancelable) e.preventDefault()
      if (amount >= 32) onChange(pathAt(e.target) ?? fallback)
    }
    // Commit on release so the rest of the same pull cannot scroll the page.
    let start: Touch | undefined
    let reveal: string | undefined
    function touchStart(e: TouchEvent) {
      reveal = undefined
      start = e.touches.length === 1 && atTop(e.target) ? e.touches[0] : undefined
    }
    function touchMove(e: TouchEvent) {
      reveal = undefined
      if (!start) return
      if (e.touches.length !== 1 || !atTop(e.target)) {
        start = undefined
        return
      }
      const touch = e.touches[0]
      const distance = touch.clientY - start.clientY
      if (distance < -4 || Math.abs(touch.clientX - start.clientX) > Math.max(6, distance)) {
        start = undefined
        return
      }
      if (distance > 4 && e.cancelable) e.preventDefault()
      if (distance >= 36) reveal = pathAt(e.target) ?? fallback
    }
    function touchEnd(e: TouchEvent) {
      if (e.type === 'touchend' && reveal && !e.touches.length) onChange(reveal)
      start = undefined
      reveal = undefined
    }
    list.addEventListener('wheel', wheel, { passive: false })
    list.addEventListener('touchstart', touchStart, { passive: true })
    list.addEventListener('touchmove', touchMove, { passive: false })
    list.addEventListener('touchend', touchEnd)
    list.addEventListener('touchcancel', touchEnd)
    return () => {
      list.removeEventListener('wheel', wheel)
      list.removeEventListener('touchstart', touchStart)
      list.removeEventListener('touchmove', touchMove)
      list.removeEventListener('touchend', touchEnd)
      list.removeEventListener('touchcancel', touchEnd)
    }
  }, [open, fallback, onChange])

  if (!open && !fallback) return null
  const label = open ? 'Hide topic path' : 'Show topic path'
  return (
    <div className="wf-path" data-open={open}>
      {open && (
        <>
          <textarea
            rows={1}
            key={current}
            className="wf-path-text"
            aria-label="Full topic path"
            readOnly
            value={current ?? ''}
            placeholder="No matching topic"
            title={current}
            onFocus={(event) => event.currentTarget.select()}
          />
          {paths.length > 1 && (
            <div className="wf-path-choices">
              <ChevronDown size={14} aria-hidden="true" />
              <select
                aria-label="Choose topic path"
                value={current}
                onChange={(e) => onChange(e.currentTarget.value)}
              >
                {paths.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}
      <button
        type="button"
        ref={button}
        aria-label={label}
        aria-expanded={open}
        title={open ? label : 'Show topic path · Pull down at the top of the tree'}
        onClick={() => onChange(open ? null : fallback)}
      >
        {open && <X size={14} aria-hidden="true" />}
      </button>
    </div>
  )
}
