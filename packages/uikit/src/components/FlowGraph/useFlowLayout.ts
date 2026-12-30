import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { settleLayout } from './settle'
import type { FlowLayout } from './types'

/** While the graph grows, only a layout that saves this much replaces the one on screen. */
const URGENT = 0.35

export interface FlowLayoutOptions {
  /** Another scope starts with a fresh layout, e.g. another graph or orientation. */
  scope?: string
  /** Pause in ms after which the graph may arrange itself again. `false`: never. Default 1200. */
  settle?: number | false
}

/** Slower than an ordinary update: all cards may move. For `useFlowTransition`. */
export const SETTLE_MS = 900

type Laid = FlowLayout | { flow: FlowLayout }
const flowOf = (l: Laid) => ('flow' in l ? l.flow : l)

/**
 * The layout of a graph that changes. Each change keeps the cards near their
 * places. When the graph rests, or gets much harder to read than it has to be,
 * the cards move once to a fresh layout; `calm` is true for that move.
 *
 * `run` makes the layout from the one on screen: `(previous) => layoutFlow({ …,
 * previous })`, or any object with that layout as `flow`. It runs again when
 * `key` changes, so let `key` hold what the layout depends on.
 */
export function useFlowLayout<T extends Laid>(
  run: (previous: FlowLayout | null) => T, key: string, { scope = '', settle = 1200 }: FlowLayoutOptions = {}
): { layout: T; calm: boolean; reset: () => void } {
  const [turn, setTurn] = useState(0)
  // `calmFor`: the graph whose layout on screen is already the fresh one.
  const seen = useRef<{ scope: string; flow: FlowLayout; calmFor?: string } | null>(null)
  const latest = useRef(run)
  latest.current = run

  const result = useMemo(() => {
    const was = seen.current?.scope === scope ? seen.current : null
    let layout = run(was?.flow ?? null)
    let calm = was?.calmFor === key
    if (was && !calm && settle !== false) {
      const better = settleLayout(flowOf(layout), flowOf(run(null)), URGENT)
      if (better) { layout = run(better); calm = true }
    }
    seen.current = { scope, flow: flowOf(layout), ...(calm && { calmFor: key }) }
    return { layout, calm }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for what `run` reads
  }, [key, scope, turn])

  useEffect(() => {
    if (settle === false || result.calm) return
    const t = setTimeout(() => {
      const better = settleLayout(flowOf(result.layout), flowOf(latest.current(null)))
      if (!better) return
      seen.current = { scope, flow: better, calmFor: key }
      setTurn((n) => n + 1)
    }, settle)
    return () => clearTimeout(t)
  }, [result, settle, scope, key])

  const reset = useCallback(() => { seen.current = null; setTurn((n) => n + 1) }, [])
  return { ...result, reset }
}
