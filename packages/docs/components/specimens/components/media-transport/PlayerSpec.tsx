import { useEffect, useRef, useState } from 'react'
import { MediaTransport, useMediaKeys } from '@dreamlake/uikit'

const LENGTH = 10

function Jump({ end = false }: { end?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width={16}
      height={16}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M3 2v12 M12 2 6 8l6 6" transform={end ? 'translate(16) scale(-1 1)' : undefined} />
    </svg>
  )
}

/** A fake 10 s clip: the transport, a phase track and time ruler, and the
 *  keyboard shortcuts scoped to this box (click it, then Space / ← → / Home End). */
export const PlayerSpec = () => {
  const [t, setT] = useState(2.5)
  const [playing, setPlaying] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!playing) return
    const id = setInterval(
      () =>
        setT((v) => {
          if (v >= LENGTH) {
            setPlaying(false)
            return LENGTH
          }
          return Math.min(LENGTH, v + 0.1)
        }),
      100
    )
    return () => clearInterval(id)
  }, [playing])
  const toggle = () => {
    if (t >= LENGTH) setT(0)
    setPlaying((p) => !p)
  }
  const step = (d: -1 | 1) => setT((v) => Math.max(0, Math.min(LENGTH, v + d)))
  const skip = (to: 'start' | 'end') => setT(to === 'start' ? 0 : LENGTH)
  useMediaKeys(box, { onTogglePlay: toggle, onStep: step, onSkip: skip })
  return (
    <div
      ref={box}
      tabIndex={0}
      className="flex w-full flex-col gap-3 rounded-lg p-3 outline-none focus-visible:ring-2 focus-visible:ring-uikit-accent"
    >
      <div className="grid h-32 place-items-center rounded-md bg-uikit-ink-5 font-uikit-mono text-uikit-muted">
        {t.toFixed(1)} s
      </div>
      <div className="flex justify-center">
        <MediaTransport
          playing={playing}
          onTogglePlay={toggle}
          onStop={() => {
            setPlaying(false)
            setT(0)
          }}
          onStep={step}
          onSkip={skip}
          stepLabel="second"
          timeline={{
            currentTime: t,
            duration: LENGTH,
            onSeek: (time) => {
              setPlaying(false)
              setT(time)
            },
            segments: [
              { id: 'reach', label: 'Reach', shortLabel: 'Go', start: 0 },
              { id: 'grasp', label: 'Grasp', shortLabel: 'Grip', start: 2 },
              { id: 'lift', label: 'Lift', start: 4 },
              { id: 'release', label: 'Release', shortLabel: 'Open', start: 8 },
            ],
            formatTime: (time) => time.toFixed(1) + ' s',
          }}
          icons={{ start: <Jump />, end: <Jump end /> }}
          buttonClassName="rounded-full"
        />
      </div>
    </div>
  )
}
