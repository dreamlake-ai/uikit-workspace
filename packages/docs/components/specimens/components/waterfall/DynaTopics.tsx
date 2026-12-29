import { useEffect, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { CameraTile, createUserActions, WaterfallPlayer, type WaterfallSignal } from '@dreamlake/uikit'

// Real Dyna paths. These short, synthetic signals make the response delay visible.
const duration = 10
const phases = [
  { id: 'reach', label: 'Reach', shortLabel: 'Go', start: 0 },
  { id: 'grasp', label: 'Grasp', shortLabel: 'Grip', start: 2 },
  { id: 'lift', label: 'Lift', start: 4 },
  { id: 'release', label: 'Release', shortLabel: 'Open', start: 8 },
]
const lanes = [
  {
    id: 'hand',
    label: 'Hands',
    intervals: [
      { id: 'close', label: 'Close', shortLabel: '›‹', start: 2, end: 3 },
      { id: 'hold', label: 'Hold', start: 3, end: 8 },
      { id: 'open', label: 'Open', shortLabel: '‹›', start: 8, end: 9 },
    ],
  },
  {
    id: 'tool',
    label: 'Tools',
    intervals: [
      { id: 'extend', label: 'Extend', shortLabel: '→', start: 0, end: 2 },
      { id: 'raise', label: 'Raise', shortLabel: '↑', start: 4, end: 6 },
      { id: 'lower', label: 'Lower', shortLabel: '↓', start: 6.5, end: 8 },
    ],
  },
]

function arm(side: 'left' | 'right'): WaterfallSignal[] {
  const right = side === 'right'
  const sign = right ? -1 : 1
  const part = right ? 'Right' : 'Left'
  const sideKey = right ? 'R' : 'L'
  const time = Array.from({ length: right ? 491 : 501 }, (_, i) => (i + (right ? 10 : 0)) / 50)
  const source = (quantity: string, kind: string, suffix = '') => {
    const topic = `/observations/${kind}_follower_${side}${suffix}`
    return {
      part,
      quantity,
      id: side + '-' + quantity.toLowerCase(),
      topic,
      targetTopic: topic.replace('_follower_', '_leader_'),
      time,
    }
  }
  const axis = (label: string, command: (t: number) => number) => ({
    label,
    target: time.map(command),
    measured: time.map((t) => command(t - 0.18)),
  })
  const ramp = (t: number, start: number, end: number) =>
    Math.min(1, Math.max(0, (t - start) / (end - start)))
  const reach = (t: number) => ramp(t, 0, 2) - ramp(t, 6, 8)
  const lift = (t: number) => ramp(t, 4, 6) - ramp(t, 6.5, 8)
  const pose = (t: number) => {
    // Synthetic unit quaternion in x, y, z, w order. Use the same sign over time.
    const a = sign * (0.14 + 0.59 * reach(t))
    const b = 0.32 - 0.55 * lift(t)
    return [
      Math.sin(a) * Math.cos(b),
      Math.cos(a) * Math.sin(b),
      -Math.sin(a) * Math.sin(b),
      Math.cos(a) * Math.cos(b),
    ]
  }
  return [
    {
      ...source('Grip', 'gripper', '_normalized'),
      topicLabel: sideKey + ' Gripper',
      shortLabel: sideKey + ' Grip',
      icon: <MoveHorizontal size={14} />,
      scaleGroup: 'gripper-opening',
      unit: '%',
      precision: 0,
      range: [0, 100],
      axes: [axis('Opening', (t) => 100 - (right ? 82 : 75) * (ramp(t, 2, 3) - ramp(t, 8, 9)))],
    },
    {
      ...source('Position', 'ee_pose', '_abs_se3'),
      range: [-275, 420],
      topicLabel: sideKey + ' Position',
      shortLabel: sideKey + ' Pos',
      scaleGroup: 'tool-position',
      unit: 'mm',
      precision: 0,
      defaultAxis: 'Z',
      axes: [
        axis('X', (t) => 80 + 265 * reach(t)),
        axis('Y', (t) => sign * (260 - 135 * reach(t))),
        axis('Z', (t) => (right ? 172 : 164) + 235 * lift(t)),
      ],
    },
    {
      ...source('Quaternion', 'ee_pose', '_abs_se3'),
      range: [-1, 1],
      topicLabel: sideKey + ' Quaternion',
      shortLabel: sideKey + ' Q',
      scaleGroup: 'orientation',
      precision: 2,
      defaultAxis: 'W',
      axes: ['X', 'Y', 'Z', 'W'].map((key, i) => axis(key, (t) => pose(t)[i])),
    },
    ...Array.from({ length: 7 }, (_, i) => ({
      ...source('J' + (i + 1), 'qpos'),
      unit: 'rad',
      precision: 2,
      parentId: 'joints',
      topicLabel: sideKey + ' J' + (i + 1),
      shortLabel: sideKey + ' J' + (i + 1),
      axes: [
        axis(
          'J' + (i + 1),
          (t) =>
            sign *
            (i === 0
              ? 0.35 + 0.5 * reach(t)
              : [0, 0.28, -0.64, -0.95, 0.77, 0.49, -0.11][i] +
                0.27 * Math.cos(i) * reach(t) +
                0.22 * Math.sin(i) * lift(t))
        ),
      ],
    })),
  ]
}
const left = arm('left'),
  right = arm('right')
const signals = left.flatMap((row, i) => [row, right[i]])
const groups = [{ id: 'joints', label: 'Joints', defaultExpanded: false }]

// A synthetic overhead view. Both jaws and both plots read the same samples.
function Hands({
  time,
  detail = false,
  pinned = false,
  rayVisible = false,
}: {
  time: number
  detail?: boolean
  pinned?: boolean
  rayVisible?: boolean
}) {
  return (
    <svg
      viewBox={detail ? '75 16 120 116' : '0 0 400 200'}
      className="h-full w-full"
      preserveAspectRatio={detail ? 'xMidYMid slice' : 'xMidYMin meet'}
      aria-label={detail ? 'Left gripper' : 'Two grippers'}
      role="img"
    >
      <rect width="400" height="200" fill="currentColor" opacity=".04" />
      {[left, right].map((arm, i) => {
        const sample = Math.max(0, Math.round(time * 50) - i * 10)
        const opening = arm[0].axes[0].measured[sample]
        const height = arm[1].axes[2].measured[sample]
        return (
          <g key={i} transform={`translate(${135 + i * 130} ${54 - (height - 164) / 12})`}>
            <rect x="-12" y="-68" width="24" height="75" rx="4" fill="#818b9b" />
            <rect x="-45" width="90" height="24" rx="6" fill="#343947" />
            <path d="M-36 12H36" stroke="#9ca3af" strokeWidth="3" />
            {[-1, 1].map((sign) => (
              <g key={sign} transform={`translate(${sign * (8 + opening * 0.27)} 0)`}>
                <rect x="-7" y="10" width="14" height="45" rx="3" fill="#626b7d" />
                <rect x="-7" y="42" width="14" height="15" rx="3" fill="#23aaff" />
              </g>
            ))}
          </g>
        )
      })}
      {pinned && (
        <path
          data-frustum=""
          d="M135 6 75 125H195Z"
          stroke="#23aaff"
          strokeWidth="1.5"
          fill="#23aaff"
          fillOpacity=".08"
        />
      )}
      {rayVisible && (
        <g data-camera-ray="">
          <path d="M135 6V125" stroke="#ff9141" strokeDasharray="5 3" strokeWidth="2" />
          <circle cx="135" cy="125" r="3" fill="#ff9141" />
        </g>
      )}
    </svg>
  )
}

export function DynaTopics({ floating = true, initiallyExpanded = true }: { floating?: boolean; initiallyExpanded?: boolean }) {
  const [userActions] = useState(() => createUserActions())
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const [placement, setPlacement] = useState<'attached' | 'detached'>('attached')
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const [pinned, setPinned] = useState(false)
  const [rayVisible, setRayVisible] = useState(false)
  const [view, setView] = useState<'timeline' | 'curves'>('curves')
  const [expanded, setExpanded] = useState(initiallyExpanded)
  const [time, setTime] = useState(2.6)
  const [playing, setPlaying] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  function seek(t: number) {
    setPlaying(false)
    setTime(Math.max(0, Math.min(duration, t)))
  }
  useEffect(() => {
    if (!playing) return
    let start: number | undefined, frame: number
    const tick = (now: number) => {
      start ??= now
      const next = Math.min(duration, time + ((now - start) * playbackRate) / 1000)
      setTime(next)
      if (next < duration) frame = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // A rate change starts from the current time. Seeking pauses the clock.
  }, [playing, playbackRate])
  return (
    <div
      data-dyna-topics={!floating ? '' : undefined}
      data-dyna-dashboard={floating ? '' : undefined}
      data-ready={ready}
      className="w-full min-w-0"
    >
      {!floating && expanded && (
        <div className="flex justify-end pb-2">
          <select
            aria-label="Playback controls"
            value={placement}
            onChange={(event) => setPlacement(event.currentTarget.value as typeof placement)}
            className="text-uikit-muted cursor-pointer bg-transparent px-1 text-[11px]"
          >
            <option value="attached">Attached</option>
            <option value="detached">Detached</option>
          </select>
        </div>
      )}
      {floating && (
        <div className="bg-uikit-ink-5 mb-1 flex h-56 overflow-hidden rounded-lg">
          <div className="w-1/5 shrink-0 border-r border-uikit-faint">
            <CameraTile
              label="Left wrist"
              pinned={pinned}
              onPinnedChange={setPinned}
              onRayVisibleChange={setRayVisible}
            >
              <Hands time={time} detail />
            </CameraTile>
          </div>
          <div className="relative min-w-0 flex-1">
            <Hands time={time} pinned={pinned} rayVisible={rayVisible} />
            <div ref={setHost} className="absolute inset-x-0 bottom-3" />
          </div>
        </div>
      )}
      <div style={{ height: floating || !expanded ? undefined : 300 }} data-dyna-preview="">
        <WaterfallPlayer
          userActions={floating ? userActions : undefined}
          transport={floating ? 'detached' : placement}
          transportHost={floating ? host : null}
          resizeEdge={floating ? 'top' : undefined}
          view={view}
          onViewChange={setView}
          height={floating ? (view === 'curves' ? 290 : undefined) : '100%'}
          groups={groups}
          disclosure={{ expanded, onExpandedChange: setExpanded, scrubber: true }}
          aria-label="Two-arm sample signals"
          signals={signals}
          phases={phases}
          lanes={lanes}
          playback={{
            currentTime: time,
            playbackRate,
            onPlaybackRateChange: setPlaybackRate,
            duration,
            step: 0.02,
            seekWhileDragging: true,
            playing,
            formatTime: (t) => t.toFixed(2) + 's',
            onSeek: seek,
            onTogglePlay: () => {
              if (time >= duration) setTime(0)
              setPlaying(!playing)
            },
            onStep: (direction) => {
              const sample = time * 50
              const next =
                direction > 0 ? Math.floor(sample + 1e-8) + 1 : Math.ceil(sample - 1e-8) - 1
              seek(next / 50)
            },
            stepLabel: 'sample',
            onSkip: (where) => seek(where === 'start' ? 0 : duration),
          }}
        />
      </div>
    </div>
  )
}
