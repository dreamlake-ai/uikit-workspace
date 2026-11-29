import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

const listSelector = '[data-uikit-reorder-list]'
const rowSelector = '[data-uikit-reorder-row]'
const gapSelector = '[data-uikit-reorder-gap]'

export type CollectionDrop = { id: string; placement: 'before' | 'after' }

function scrollParent(element: HTMLElement) {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
  }
  return null
}

/** Pointer reordering for rendered collection rows. The caller renders the
 * insertion gap and owns persistence and keyboard move actions. */
export function useCollectionReorder(onDrop: (id: string, destination: CollectionDrop) => void) {
  const [drag, setDrag] = useState<{ id: string; height: number; destination?: CollectionDrop }>()
  const cleanup = useRef<(() => void) | null>(null)
  const dropRef = useRef(onDrop)
  dropRef.current = onDrop
  useEffect(() => () => cleanup.current?.(), [])

  const begin = (id: string, event: ReactPointerEvent<HTMLElement>) => {
    if (
      event.button !== 0 ||
      !event.isPrimary ||
      event.pointerType === 'touch' ||
      cleanup.current ||
      !(event.target instanceof Element) ||
      event.target.closest('button, input, textarea, select, [contenteditable], [draggable=true]')
    )
      return

    const row = event.currentTarget
    const list = row.closest<HTMLElement>(listSelector)
    if (!list) return
    const owner = row.ownerDocument.defaultView
    if (!owner) return
    const pointer = event.pointerId
    const initialX = event.clientX
    const initialY = event.clientY
    const height = row.getBoundingClientRect().height
    const scroller = scrollParent(list)
    let x = initialX
    let y = initialY
    let started = false
    let frame = 0
    let destination: CollectionDrop | undefined

    const updateDestination = () => {
      const bounds = list.getBoundingClientRect()
      const viewport = scroller?.getBoundingClientRect()
      const top = Math.max(0, viewport?.top ?? 0)
      const bottom = Math.min(owner.innerHeight, viewport?.bottom ?? owner.innerHeight)
      let next: CollectionDrop | undefined
      if (x >= bounds.left - 12 && x <= bounds.right + 12 && y >= top && y <= bottom) {
        const gap = list.querySelector(gapSelector)?.getBoundingClientRect()
        // The gap displaces its neighbors. Hold the insertion while the pointer
        // is over that same gap so the rows cannot oscillate underneath it.
        if (gap && y >= gap.top && y < gap.bottom) return
        const rows = [...list.querySelectorAll<HTMLElement>(rowSelector)].filter(
          (candidate) =>
            candidate.dataset.uikitReorderRow !== id && candidate.closest(listSelector) === list
        )
        const target = rows.find((candidate) => y < candidate.getBoundingClientRect().bottom)
        if (target?.dataset.uikitReorderRow) {
          const { top, height } = target.getBoundingClientRect()
          next = {
            id: target.dataset.uikitReorderRow,
            placement: y < top + height / 2 ? 'before' : 'after',
          }
        } else {
          const last = rows.at(-1)?.dataset.uikitReorderRow
          if (last) next = { id: last, placement: 'after' }
        }
      }
      if (next?.id === destination?.id && next?.placement === destination?.placement) return
      destination = next
      setDrag({ id, height, destination })
    }

    const tick = () => {
      frame = 0
      updateDestination()
      if (!scroller || !destination) return
      const { top, bottom } = scroller.getBoundingClientRect()
      const edge = 40
      const speed =
        y < top + edge
          ? -Math.ceil((top + edge - y) / 3)
          : y > bottom - edge
            ? Math.ceil((y - bottom + edge) / 3)
            : 0
      if (!speed) return
      const before = scroller.scrollTop
      scroller.scrollTop += speed
      if (scroller.scrollTop !== before) frame = owner.requestAnimationFrame(tick)
    }

    const move = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointer) return
      x = moveEvent.clientX
      y = moveEvent.clientY
      if (!started) {
        if (Math.hypot(x - initialX, y - initialY) < 6) return
        started = true
        row.setPointerCapture?.(pointer)
        setDrag({ id, height })
      }
      moveEvent.preventDefault()
      if (!frame) frame = owner.requestAnimationFrame(tick)
    }

    const stop = () => {
      cleanup.current = null
      owner.cancelAnimationFrame(frame)
      owner.removeEventListener('pointermove', move)
      owner.removeEventListener('pointerup', finish)
      owner.removeEventListener('pointercancel', cancel)
      owner.removeEventListener('keydown', escape)
      owner.removeEventListener('blur', stop)
      if (row.hasPointerCapture?.(pointer)) row.releasePointerCapture(pointer)
      if (started) setDrag(undefined)
    }
    const cancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId === pointer) stop()
    }
    const escape = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') stop()
    }
    const finish = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== pointer) return
      if (started) {
        x = upEvent.clientX
        y = upEvent.clientY
        updateDestination()
        // The browser still dispatches a click after pointerup over a link.
        const suppressClick = (click: MouseEvent) => {
          click.preventDefault()
          click.stopImmediatePropagation()
        }
        owner.addEventListener('click', suppressClick, { capture: true, once: true })
        owner.setTimeout(() => owner.removeEventListener('click', suppressClick, true), 0)
      }
      stop()
      if (started && destination) dropRef.current(id, destination)
    }

    cleanup.current = stop
    owner.addEventListener('pointermove', move, { passive: false })
    owner.addEventListener('pointerup', finish)
    owner.addEventListener('pointercancel', cancel)
    owner.addEventListener('keydown', escape)
    owner.addEventListener('blur', stop)
  }

  return {
    drag,
    listProps: { 'data-uikit-reorder-list': '', 'data-uikit-reordering': drag ? '' : undefined },
    rowProps: (id: string) => ({
      'data-uikit-reorder-row': id,
      'data-uikit-reorder-source': drag?.id === id ? '' : undefined,
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => begin(id, event),
    }),
  }
}
