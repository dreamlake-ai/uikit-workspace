import { useEffect, useRef, useState } from 'react'

/** A normal scroll back to the top reveals the common folder. Also handle a pull
 * on a short list where the browser cannot change scrollTop. */
export function useTopicPrefix(prefix: string, hidden: boolean) {
  const windowRef = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState('')
  const revealed = !!prefix && shown === prefix

  useEffect(() => {
    const list = windowRef.current
    if (!list || hidden || !prefix || revealed) return

    const reveal = () => setShown(prefix)
    let previous = list.scrollTop
    let height = list.scrollHeight
    const scroll = () => {
      // Filtering and collapsing a branch can clamp scrollTop without a gesture.
      if (previous > 0 && list.scrollTop <= 0 && height === list.scrollHeight) reveal()
      previous = list.scrollTop
      height = list.scrollHeight
    }
    const atTop = (target: EventTarget | null) =>
      list.scrollTop <= 0 && target instanceof Element && target.closest('.wf-column,.wf-rowhead')
    const pageUp = (event: KeyboardEvent) => {
      if (
        event.key !== 'PageUp' ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        !atTop(event.target) ||
        (event.target as Element).closest('input,select,textarea,[contenteditable]')
      )
        return
      event.preventDefault()
      reveal()
    }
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
      if (amount >= 32) reveal()
    }
    // Commit on release so the rest of the same pull cannot scroll the page.
    let start: Touch | undefined
    let pulled = false
    function touchStart(e: TouchEvent) {
      pulled = false
      start = e.touches.length === 1 && atTop(e.target) ? e.touches[0] : undefined
    }
    function touchMove(e: TouchEvent) {
      pulled = false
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
      if (distance >= 36) pulled = true
    }
    function touchEnd(e: TouchEvent) {
      if (e.type === 'touchend' && pulled && !e.touches.length) reveal()
      start = undefined
      pulled = false
    }
    list.addEventListener('keydown', pageUp)
    list.addEventListener('scroll', scroll)
    list.addEventListener('wheel', wheel, { passive: false })
    list.addEventListener('touchstart', touchStart, { passive: true })
    list.addEventListener('touchmove', touchMove, { passive: false })
    list.addEventListener('touchend', touchEnd)
    list.addEventListener('touchcancel', touchEnd)
    return () => {
      list.removeEventListener('keydown', pageUp)
      list.removeEventListener('scroll', scroll)
      list.removeEventListener('wheel', wheel)
      list.removeEventListener('touchstart', touchStart)
      list.removeEventListener('touchmove', touchMove)
      list.removeEventListener('touchend', touchEnd)
      list.removeEventListener('touchcancel', touchEnd)
    }
  }, [prefix, hidden, revealed])

  return { windowRef, revealed }
}
