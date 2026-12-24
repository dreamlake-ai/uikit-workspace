import { useEffect, useRef, useState } from 'react'
import { MediaScrubber, MediaTransport, useMediaKeys } from '@dreamlake/uikit'

const duration = 8
const contacts = [0.4, 0.85, 1.3, 2.1, 2.13, 2.16, 2.19, 2.22, 3.4, 4.8, 5.25, 6.7, 7.5]

export function ScrubberSpec() {
  const panel = useRef<HTMLDivElement>(null)
  const origin = useRef(0)
  const [time, setTime] = useState(2.75)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const seek = (next: number) => {
    setPlaying(false)
    setTime(next)
  }
  const controls = {
    onTogglePlay() {
      if (time === duration) setTime(0)
      origin.current = performance.now() - (time === duration ? 0 : time) * 1000
      setPlaying(!playing)
    },
    onStep(direction: -1 | 1) {
      const next =
        direction === 1
          ? (contacts.find((t) => t > time) ?? duration)
          : ([...contacts].reverse().find((t) => t < time) ?? 0)
      seek(next)
    },
    onSkip(where: 'start' | 'end') {
      seek(where === 'start' ? 0 : duration)
    },
  }
  useMediaKeys(panel, controls)

  useEffect(() => {
    if (!playing) return
    let frame: number
    const tick = (now: number) => {
      const next = Math.min(duration, (now - origin.current) / 1000)
      setTime(next)
      if (next < duration) frame = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  return (
    <div
      ref={panel}
      data-contact-scrubber=""
      data-ready={ready}
      role="group"
      aria-label="Gripper contacts"
      tabIndex={0}
      className="flex w-full min-w-0 flex-col gap-2 rounded-lg p-3 focus-visible:outline-2 focus-visible:outline-uikit-accent"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs">
          <span className="size-[7px] rotate-45 rounded-[1px] bg-[#ffca37] ring-1 ring-[#704f00]/45" />
          {contacts.length} contacts
        </span>
        <MediaTransport compact playing={playing} stepLabel="contact" {...controls} />
      </div>
      <div className="flex items-center gap-3 font-uikit-mono text-xs tabular-nums">
        <span>{time.toFixed(2)}s</span>
        <MediaScrubber
          label="Gripper contact time"
          value={time}
          duration={duration}
          events={contacts}
          onStep={controls.onStep}
          step={0.01}
          onSeek={seek}
        />
        <span className="text-uikit-muted">{duration.toFixed(2)}s</span>
      </div>
    </div>
  )
}
