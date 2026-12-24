import { useEffect, useRef, useState } from 'react'
import { MediaTransport, TransportButton, useMediaKeys } from '@dreamlake/uikit'
import { RotateCcw } from 'lucide-react'

// A 50 Hz controller calls a policy every tenth tick.
const tickMs = 20
const ticksPerCall = 10
const end = 120

export function CompactSpec() {
  const player = useRef<HTMLDivElement>(null)
  const [tick, setTick] = useState(0)
  const [playing, setPlaying] = useState(false)

  function seek(next: number) {
    setPlaying(false)
    setTick(Math.max(0, Math.min(end, next)))
  }
  function toggle() {
    if (tick === end) setTick(0)
    setPlaying(!playing)
  }
  const step = (direction: -1 | 1) => seek(tick + direction)
  const nextCall = (Math.floor(tick / ticksPerCall) + 1) * ticksPerCall
  useMediaKeys(player, { onTogglePlay: toggle, onStep: step })

  useEffect(() => {
    if (!playing) return
    const start = performance.now() - tick * tickMs
    let frame: number
    function advance(now: number) {
      const next = Math.max(0, Math.floor((now - start) / tickMs))
      setTick(Math.min(end, next))
      if (next >= end) setPlaying(false)
      else frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
    // Each play or resume takes its time origin from the paused tick.
  }, [playing])

  return (
    <div
      ref={player}
      role="group"
      aria-label="Controller and policy"
      tabIndex={0}
      className="flex flex-wrap items-center justify-center gap-1 rounded-md p-1 text-xs focus-visible:ring-2 focus-visible:ring-uikit-accent"
    >
      <TransportButton compact label="Return to tick zero" onClick={() => seek(0)}>
        <RotateCcw size={13} />
      </TransportButton>
      <MediaTransport
        compact
        playing={playing}
        onTogglePlay={toggle}
        onStep={step}
        stepLabel="tick"
      />
      <output className="px-1 font-uikit-mono tabular-nums" aria-live="off">
        {((tick * tickMs) / 1000).toFixed(2)} s
      </output>
      <TransportButton
        compact
        label="Next policy call"
        className="w-auto px-2"
        disabled={tick === end}
        onClick={() => seek(nextCall)}
      >
        Next call
      </TransportButton>
    </div>
  )
}
