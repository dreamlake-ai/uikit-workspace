import { TimelineRange } from './useTimelineWheel'
import { useContext, memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronUp } from 'lucide-react'
import { Badge } from '../Badge'
import { Popover, PopoverContent, PopoverTrigger } from '../Popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../Tooltip'

/** Source time can stand still or go backwards. IDs preserve input order. */
export type UserAction = Readonly<{
  id: number
  run: number
  time: number
  label: string
  detail?: string
}>

/** Keep a bounded, in-memory history per player. Never infer intent from clock changes. */
export function createUserActions(hint = 'Use the player to see actions here') {
  let events: readonly UserAction[] = []
  let run = 1
  let next = 1
  const listeners = new Set<() => void>()
  function record(time: number, label: string, detail?: string) {
    if (!Number.isFinite(time) || time < 0 || !label.trim()) return
    events = [...events.slice(-255), { id: next++, run, time, label, detail }]
    listeners.forEach(listener => listener())
  }
  return {
    hint,
    record,
    /** Retain previous attempts for comparison without overlaying them on the new run. */
    reset(label = 'Reset', detail?: string) {
      run++
      record(0, label, detail)
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => events,
  }
}

export type UserActions = ReturnType<typeof createUserActions>

function layout(events: readonly UserAction[], duration: number, width: number) {
  const run = events.at(-1)?.run
  const groups: { x: number; items: UserAction[] }[] = []
  if (!duration || !width) return groups
  const sorted = events.filter(e => e.run === run && e.time <= duration)
    .sort((a,b) => a.time - b.time || a.id - b.id)
  for (const event of sorted) {
    const x = (event.time / duration) * width
    const prev = groups.at(-1)
    if (prev && x - prev.x < 28) prev.items.push(event)
    else groups.push({ x, items: [event] })
  }
  return groups
}

type Props = {
  actions: UserActions
  duration: number
  disabled?: boolean
  seek: (time: number) => void
  formatTime: (time: number) => string
}

/** Nearby marks share a hit target. The full list stays in input order. */
export const UserActionRow = memo(function UserActionRow({ actions, duration, disabled, seek, formatTime }: Props) {
  const events = useSyncExternalStore(actions.subscribe, actions.getSnapshot, actions.getSnapshot)
  const [open, setOpen] = useState(false)
  const track = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const node = track.current!
    const measure = () => setWidth(node.getBoundingClientRect().width)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const range = useContext(TimelineRange)
  const groups = useMemo(() => layout(events,duration,width), [events,duration,width])
  const current = events.at(-1)?.run
  const jump = (event: UserAction) => {
    setOpen(false)
    seek(event.time)
  }
  return (
    <div className="wf-user-row" data-user-actions="" role="group" aria-label="User actions">
      <Popover showArrow={false} side="top" align="start" open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="wf-user-trigger" aria-label="User actions">
          <span>User actions</span><ChevronUp aria-hidden size={16} />
        </PopoverTrigger>
        <PopoverContent className="wf-user-log" aria-label="User action history">
          <strong>User actions</strong>
          {events.length === 0 ? <p>{actions.hint}</p> : <>
            <p>Select a time to pause there. This won’t repeat the action.</p>
            <ol>
              {[...events].reverse().map((event,i) => (
                <li key={event.id}>
                  {events[events.length-i]?.run !== event.run && current !== 1 && <small>Run {event.run}</small>}
                  <button type="button" disabled={disabled || event.run !== current || event.time > duration}
                    onClick={() => jump(event)} data-user-action={event.id}>
                    <time>{formatTime(event.time)}</time>
                    <span>{event.label}{event.detail && <small>{event.detail}</small>}</span>
                  </button>
                </li>
              ))}
            </ol>
          </>}
        </PopoverContent>
      </Popover>
      <div className="wf-user-track" ref={track}>
        {!events.length && <span className="wf-user-hint">{actions.hint}</span>}
        <TooltipProvider>
          {groups.filter(g => g.x >= width * range.start && g.x <= width * range.end).map(({x,items},index) => {
            const first = items[0]
            const space = (groups[index+1]?.x ?? width) - x
            const count = items.length
            const title = first.label+' · '+formatTime(first.time)
            return (
              <Tooltip key={items[0].id}>
                <TooltipTrigger asChild>
                  <button type="button" disabled={disabled} className="wf-user-mark"
                    style={{ left: 'min(' + 100 * x / width + '%, 100% - 6px)', width: Math.max(22, Math.min(130, space - 3)) }}
                    data-action-time={first.time} data-action-count={count}
                    aria-label={count > 1 ? count+' actions including '+title : title}
                    onClick={() => jump(first)}>
                    {count > 1
                      ? <Badge type="circle" aria-hidden className="wf-user-count">{count}</Badge>
                      : <i aria-hidden />}
                    {space>60 && <span>{first.label}</span>}
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {items.slice(0, 4).map(item => <div key={item.id}>{formatTime(item.time)} · {item.label}{item.detail ? ' · '+item.detail : ''}</div>)}
                  {count>4 && <div>See all {count} in User actions</div>}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </TooltipProvider>
      </div>
    </div>
  )
})
