import { useEffect, useState, useSyncExternalStore } from 'react'
import { waitingWires, without } from './crossings'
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

const NONE: ReadonlySet<string> = new Set()

interface Move { from: FlowLayout; to: FlowLayout; t: number; waiting: ReadonlySet<string> }
const pictureOf = ({ from, to, t, waiting }: Move) => (t >= 1 ? to : without(mixLayouts(from, to, ease(t)), waiting))

/**
 * Glide from the layout on screen to `target`. Draw both the cards and the
 * connectors from the returned layout: each frame holds them together.
 * A connector that would cross others on the way is not in these frames. It is
 * drawn along its own line when the cards have arrived.
 */
export function useFlowTransition(
  target: FlowLayout,
  { duration = 420, instant = false }: { duration?: number; instant?: boolean } = {}
): FlowLayout {
  const still = useStillMotion()
  const now = instant || still || duration <= 0
  const [move, setMove] = useState({ from: target, to: target, t: 1, waiting: NONE })
  let shown = move
  if (move.to !== target) {
    const from = now ? target : pictureOf(move)
    shown = { from, to: target, t: now ? 1 : 0, waiting: waitingWires(from, target) }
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
  return now ? target : pictureOf(shown)
}
