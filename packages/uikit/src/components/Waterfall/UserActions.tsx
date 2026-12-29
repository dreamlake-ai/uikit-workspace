import { TimelineRange } from './useTimelineWheel'
import { useContext, memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ChevronUp } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '../Popover'

/** Source time can stand still or go backwards. IDs preserve input order. */
export type UserAction = Readonly<{
  id: number
  run: number
  time: number
  label: string
  detail?: string
  metadata?: Readonly<Record<string, unknown>>
}>

export type UserActionPlugins = {
  /** Decoration only. The timeline owns the button, accessible name and seek behavior. */
  renderMarker?: (items: readonly UserAction[]) => ReactNode
  /** Replace the default metadata list with application-specific content. */
  renderMetadata?: (event: UserAction) => ReactNode
}

/** Keep a bounded, in-memory history per player. Never infer intent from clock changes. */
export function createUserActions(hint = 'Use the player to see actions here') {
  let events: readonly UserAction[] = []
  let run = 1
  let next = 1
  const listeners = new Set<() => void>()
  function record(time: number, label: string, detail?: string, metadata?: UserAction['metadata']) {
    if (!Number.isFinite(time) || time < 0 || !label.trim()) return
    events = [...events.slice(-255), { id: next++, run, time, label, detail, metadata }]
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

function layout(events: readonly UserAction[], origin: number, duration: number, width: number, range: { start: number; end: number }) {
  const run = events.at(-1)?.run
  const groups: { x: number; items: UserAction[] }[] = []
  if (!duration || !width) return groups
  // Cull before grouping so an off-screen mark never swallows the first visible one.
  const sorted = events.filter(e => e.run === run && e.time >= origin + duration * range.start && e.time <= origin + duration * range.end)
    .sort((a,b) => a.time - b.time || a.id - b.id)
  for (const event of sorted) {
    // Keep a full 24px hit area inside the rail even at the first and last frame.
    const inset = Math.min(12, width / 2)
    const x = Math.max(inset, Math.min(width - inset, ((event.time - origin) / duration) * width))
    const prev = groups.at(-1)
    if (prev && x - prev.x < 28) prev.items.push(event)
    else groups.push({ x, items: [event] })
  }
  return groups
}

type Props = {
  actions: UserActions
  actionPlugins?: UserActionPlugins
  origin?: number
  duration: number
  disabled?: boolean
  seek: (time: number) => void
  formatTime: (time: number) => string
}

function printable(value: unknown) {
  if (typeof value === 'string') return value
  try { return JSON.stringify(value) ?? String(value) }
  catch { return 'Unavailable' }
}

function metadataFor(event: UserAction, plugins?: UserActionPlugins) {
  if (plugins?.renderMetadata) return plugins.renderMetadata(event)
  const entries = Object.entries(event.metadata ?? {})
  if (!entries.length) return null
  return (
    <dl className="wf-user-metadata">
      {entries.map(([key,value]) => (
        <div key={key}><dt>{key}</dt><dd>{printable(value)}</dd></div>
      ))}
    </dl>
  )
}

type MarkProps = Pick<Props, 'formatTime' | 'actionPlugins' | 'disabled' | 'seek'> & {
  items: readonly UserAction[]
  offset: number
}

function ActionMark({ items, offset, disabled, formatTime, actionPlugins, seek }: MarkProps) {
  const [open, setOpen] = useState(false)
  const first = items[0]
  const title = first.label + ' · ' + formatTime(first.time)
  const label = items.length > 1 ? items.length + ' actions including ' + title : title
  const props = {
    disabled,
    className: 'wf-user-mark',
    style: { left: offset + '%' },
    'data-action-time': first.time,
    'data-action-count': items.length,
    'aria-label': label,
    title: label,
  }
  const icon = <span aria-hidden="true">{actionPlugins?.renderMarker?.(items) ?? <i className="wf-user-diamond" />}</span>
  const metadata = items.map(event => metadataFor(event, actionPlugins))
  if (items.length === 1 && !first.detail && metadata[0] == null) {
    return <button type="button" {...props} onClick={() => seek(first.time)}>{icon}</button>
  }
  return (
    <Popover side="top" open={open} onOpenChange={setOpen}>
      <PopoverTrigger {...props}>{icon}</PopoverTrigger>
      <PopoverContent className="wf-user-log wf-action-info" aria-label={label}>
        <ol>
          {items.map((event,i) => (
            <li key={event.id}>
              <strong>{event.label}</strong>
              {event.detail && <p>{event.detail}</p>}
              {metadata[i]}
              <button type="button" disabled={disabled} data-user-action={event.id}
                onClick={() => { setOpen(false); seek(event.time) }}>
                Jump to <time>{formatTime(event.time)}</time>
              </button>
            </li>
          ))}
        </ol>
      </PopoverContent>
    </Popover>
  )
}

/** Nearby marks share a hit target. The full list stays in input order. */
export const UserActionRow = memo(function UserActionRow({ actions, actionPlugins, origin = 0, duration, disabled, seek, formatTime }: Props) {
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
  const groups = useMemo(() => layout(events,origin,duration,width,range), [events,origin,duration,width,range])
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
                  <button type="button" disabled={disabled || event.run !== current || event.time < origin || event.time > origin + duration}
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
        {groups.map(({x,items}) => (
          <ActionMark key={items[0].id} items={items} offset={100*x/width}
            disabled={disabled} seek={seek} formatTime={formatTime} actionPlugins={actionPlugins} />
        ))}
      </div>
    </div>
  )
})
