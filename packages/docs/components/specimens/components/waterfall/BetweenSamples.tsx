import { useEffect, useRef, useState } from 'react'
import { WaterfallPlayer, sampleSpan } from '@dreamlake/uikit'

// Four keyframes in seconds. Only the middle pair changes the carriage position.
const times = [0, 0.04, 0.12, 0.16]
const x = [0, 0, 80, 80]
const phases = [
  { id: 'start', label: 'Hold', start: 0 },
  { id: 'move', label: 'Move', start: 0.04 },
  { id: 'end', label: 'Hold', start: 0.12 },
]
const duration = times[times.length - 1]
const ms = (t: number) => Math.round(t * 1000) + ' ms'

export function BetweenSamples() {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const [expanded, setExpanded] = useState(true)
  const [rate, setRate] = useState(0.05)
  const [time, setTime] = useState(0.08)
  const [playing, setPlaying] = useState(false)
  const start = useRef(0)
  const seek = (t: number) => {
    setPlaying(false)
    setTime(t)
  }
  const controls = {
    playing,
    onTogglePlay() {
      const at = time === duration ? 0 : time
      setTime(at)
      start.current = performance.now() - (at * 1000) / rate
      setPlaying(!playing)
    },
    onStep(direction: -1 | 1) {
      seek(
        direction > 0
          ? (times.find((t) => t > time) ?? duration)
          : ([...times].reverse().find((t) => t < time) ?? 0)
      )
    },
  }
  useEffect(() => {
    if (!playing) return
    let frame: number
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(duration, ((now - start.current) * rate) / 1000))
      setTime(t)
      if (t < duration) frame = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, rate])

  const { from, to, alpha } = sampleSpan(times, time)!
  const position = x[from] + alpha * (x[to] - x[from])
  return (
    <div className="wf-player w-full min-w-0 text-xs" data-between-samples="">
      <div className="my-4 grid gap-3">
        {[
          { name: 'Keyframe', value: x[from], color: 'var(--np-target)' },
          { name: 'Animation', value: position, color: 'var(--np-measured)' },
        ].map(({ name, value, color }) => (
          <div key={name} className="flex items-center gap-2" data-motion={name}>
            <span className="w-16">{name}</span>
            <div className="bg-uikit-ink-10 relative mx-2 h-px flex-1" aria-hidden="true">
              <span
                style={{ backgroundColor: color, left: (value / 80) * 100 + '%' }}
                className="absolute top-1/2 h-3 w-4 -translate-x-1/2 -translate-y-1/2 rounded-sm"
              />
            </div>
            <output className="font-uikit-mono w-16 text-right tabular-nums">
              {value.toFixed(1)} mm
            </output>
          </div>
        ))}
      </div>
      <div ref={setHost} className="mb-3" />
      <WaterfallPlayer
        transportHost={host}
        disclosure={{ expanded, onExpandedChange: setExpanded, scrubber: true }}
        playback={{
          ...controls,
          currentTime: time,
          duration,
          onSeek: seek,
          seekWhileDragging: true,
          step: 0.001,
          stepLabel: 'keyframe',
          formatTime: ms,
          formatTick: ms,
          playbackRates: [0.05, 0.1, 0.25, 0.5, 1],
          playbackRate: rate,
          onPlaybackRateChange: (next) => {
            start.current = performance.now() - (time * 1000) / next
            setRate(next)
          },
        }}
        phases={phases}
      />
      <button
        type="button"
        onClick={() => seek(0.08)}
        className="bg-uikit-ink-5 hover:bg-uikit-ink-8 mt-2 cursor-pointer rounded-md px-2 py-1"
      >
        Go to 80 ms
      </button>
    </div>
  )
}
