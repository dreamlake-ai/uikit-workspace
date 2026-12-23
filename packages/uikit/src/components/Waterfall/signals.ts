/** One component of a physical quantity. Missing samples are gaps, including NaN. */
export interface WaterfallAxis {
  label: string
  measured: ArrayLike<number>
  target?: ArrayLike<number>
}

/** One strip for a single part and quantity. All its axes use the same units,
 * sample times, and vertical scale. Two strips may share a source pose. */
export interface WaterfallSignal {
  id: string
  part: string
  quantity: string
  unit?: string
  precision?: number
  /** Seconds, in ascending order. Use a missing value to break a trace. */
  time: ArrayLike<number>
  axes: readonly WaterfallAxis[]
  /** A known physical range, or auto-fit to all measured and target samples. */
  range?: readonly [number, number]
  /** Axis that supplies the paired readings until someone chooses another. */
  defaultAxis?: string
  /** A short display name. Both complete topic paths remain searchable. */
  topicLabel?: string
  shortLabel?: string
  /** Hidden in the default list but included in search. */
  collapsed?: boolean
  icon?: import('react').ReactNode
  topic?: string
  targetTopic?: string
}

/** Outside the sampled interval don't extrapolate a measurement. */
export function nearestSample(time: ArrayLike<number>, at: number) {
  if (!time.length || !Number.isFinite(at) || at < time[0] || at > time[time.length - 1]) return -1
  let lo = 0,
    hi = time.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (time[mid] < at) lo = mid + 1
    else hi = mid
  }
  return lo && at - time[lo - 1] <= time[lo] - at ? lo - 1 : lo
}

export function signalBounds(row: WaterfallSignal): readonly [number, number] {
  if (row.range && Number.isFinite(row.range[1] - row.range[0]) && row.range[1] > row.range[0])
    return row.range
  let min = Infinity,
    max = -Infinity
  for (const axis of row.axes) {
    for (const values of [axis.measured, axis.target]) {
      if (!values) continue
      for (let i = 0; i < Math.min(row.time.length, values.length); i++) {
        const n = values[i]
        if (Number.isFinite(n) && Number.isFinite(row.time[i])) {
          min = Math.min(min, n)
          max = Math.max(max, n)
        }
      }
    }
  }
  if (min === Infinity) return [0, 1]
  if (min === max) return [min - 1, max + 1]
  return [min, max]
}

export function sharedTopicPath(signals: readonly WaterfallSignal[]) {
  const paths = signals.flatMap((s) => [s.topic, s.targetTopic].filter((x): x is string => !!x))
  if (paths.length < 2) return ''
  let prefix = paths[0].slice(0, paths[0].lastIndexOf('/') + 1)
  for (const path of paths) {
    while (prefix.length > 1 && !path.startsWith(prefix))
      prefix = prefix.slice(0, prefix.lastIndexOf('/', prefix.length - 2) + 1)
    if (prefix.length <= 1) return ''
  }
  return prefix.length > 1 ? prefix : ''
}

export function matchesSignal(signal: WaterfallSignal, query: string) {
  const fields = [
    signal.id,
    signal.part,
    signal.quantity,
    signal.topic,
    signal.targetTopic,
    signal.unit,
    ...signal.axes.map((a) => a.label),
  ]
    .join(' ')
    .toLowerCase()
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => fields.includes(word))
}

export const ordinate = (n: number, [min, max]: readonly [number, number]) =>
  100 - ((Math.max(min, Math.min(max, n)) - min) * 100) / (max - min)

/** Preserve short force peaks when a time bin contains many samples. Separate
 * subpaths prevent interpolation across missing samples or recording gaps. */
export function signalPath(
  time: ArrayLike<number>,
  values: ArrayLike<number>,
  domain: readonly [number, number],
  range: readonly [number, number]
) {
  const [from, to] = domain
  const scale = 1000 / (to - from)
  let out = '',
    pen = false
  let bin = -1,
    first = -1,
    last = -1,
    low = -1,
    high = -1
  const emit = (i: number) => {
    out +=
      (pen ? 'L' : 'M') +
      Math.round((time[i] - from) * scale * 100) / 100 +
      ' ' +
      Math.round(ordinate(values[i], range) * 100) / 100
    pen = true
  }
  const flush = () => {
    if (first < 0) return
    emit(first)
    const a = Math.min(low, high),
      b = Math.max(low, high)
    if (a !== first && a !== last) emit(a)
    if (b !== first && b !== last && b !== a) emit(b)
    if (last !== first) emit(last)
    first = -1
  }
  for (let i = 0; i < Math.min(time.length, values.length); i++) {
    const t = time[i],
      n = values[i]
    if (!Number.isFinite(t) || !Number.isFinite(n)) {
      flush()
      pen = false
      continue
    }
    if (t < from && time[i + 1] < from) continue
    if (t > to && i && time[i - 1] > to) break
    const next = Math.floor((t - from) * scale)
    if (first < 0 || bin !== next) {
      flush()
      first = low = high = i
      bin = next
    } else {
      if (n < values[low]) low = i
      if (n > values[high]) high = i
    }
    last = i
  }
  flush()
  return out
}
