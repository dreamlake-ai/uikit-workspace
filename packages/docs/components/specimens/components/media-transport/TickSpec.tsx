import { useRef, useState } from 'react'
import { TransportButton, useMediaKeys } from '@dreamlake/uikit'
import { ChevronLeft, ChevronRight } from 'lucide-react'

// Inspect individual control ticks in a recorded run.
const disturbance = 104
const lastTick = 156

export function TickSpec() {
  const player = useRef<HTMLDivElement>(null)
  const [tick, setTick] = useState(0)
  const step = (direction: -1 | 1) => setTick((t) => Math.max(0, Math.min(lastTick, t + direction)))
  useMediaKeys(player, { onStep: step })

  return (
    <div
      ref={player}
      role="group"
      aria-label="Inspect ticks"
      tabIndex={0}
      className="flex flex-wrap items-center justify-center gap-1 rounded-md p-1 text-xs focus-visible:ring-2 focus-visible:ring-uikit-accent"
    >
      <TransportButton
        compact
        label="Previous tick (←)"
        disabled={tick === 0}
        onClick={() => step(-1)}
      >
        <ChevronLeft size={13} />
      </TransportButton>
      <output className="min-w-[8ch] text-center font-uikit-mono tabular-nums">Tick {tick}</output>
      <TransportButton
        compact
        label="Next tick (→)"
        disabled={tick === lastTick}
        onClick={() => step(1)}
      >
        <ChevronRight size={13} />
      </TransportButton>
      <TransportButton
        compact
        label="Jump to push"
        className="w-auto px-2"
        onClick={() => setTick(disturbance)}
      >
        Jump to push
      </TransportButton>
    </div>
  )
}
