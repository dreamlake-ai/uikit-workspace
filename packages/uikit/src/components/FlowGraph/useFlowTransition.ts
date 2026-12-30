import { useEffect, useState, useSyncExternalStore } from 'react'
import { mixLayouts } from './geometry'
import type { FlowLayout } from './types'

const QUERY = '(prefers-reduced-motion: reduce)'
const watch = (changed: () => void) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const m = window.matchMedia(QUERY)
  m.addEventListener('change', changed)
  return () => m.removeEventListener('change', changed)
}
export const useStillMotion = () =>
  useSyncExternalStore(watch, () => !!window.matchMedia?.(QUERY).matches, () => false)

const ease = (t: number) => 1 - (1 - t) ** 3

/**
 * Glide from the layout on screen to `target`. Draw both the cards and the
 * connectors from the returned layout: each frame holds them together.
 */
export function useFlowTransition(
  target: FlowLayout,
  { duration = 420, instant = false }: { duration?: number; instant?: boolean } = {}
): FlowLayout {
  const still = useStillMotion()
  const now = instant || still || duration <= 0
  const [move, setMove] = useState({ from: target, to: target, t: 1 })
  let shown = move
  if (move.to !== target) {
    shown = now
      ? { from: target, to: target, t: 1 }
      : { from: mixLayouts(move.from, move.to, ease(move.t)), to: target, t: 0 }
    setMove(shown)
  }
  useEffect(() => {
    if (now) return
    let frame = 0
    let start = 0
    const step = (time: number) => {
      start ||= time
      const t = Math.min(1, (time - start) / duration)
      setMove((m) => (m.to === target && m.t < 1 ? { ...m, t } : m))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, now])
  return now ? target : mixLayouts(shown.from, shown.to, ease(shown.t))
}
