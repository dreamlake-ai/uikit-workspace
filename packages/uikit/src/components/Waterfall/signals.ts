/** One component of a physical quantity. Missing samples are gaps, including NaN. */
export interface WaterfallAxis {
  label: string
  measured: ArrayLike<number>
  target?: ArrayLike<number>
}

/** An optional branch in the signal list. The id survives label changes. */
export interface WaterfallGroup {
  id: string
  label: string
  parentId?: string | null
  /** Groups start open. Multi-axis signals start folded into a single plot. */
  defaultExpanded?: boolean
}

/** One strip for a single part and quantity. All its axes use the same units,
 * sample times, and vertical scale. Two strips may share a source pose. */
export interface WaterfallSignal {
  id: string
  /** Signals in the same group share a scale within each unit by default. */
  parentId?: string | null
  /** Share a scale across groups by key, or pass false for an independent scale. */
  scaleGroup?: string | false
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

/**
 * Look up the bracketing samples for an animation. Times are in ascending
 * seconds. At an exact key both indices are equal. No extrapolation.
 */
export function sampleSpan(time: ArrayLike<number>, at: number) {
  if (!Number.isFinite(at) || !time.length) return null
  // A decimal key such as 0.12 is stored as 0.119999997... on a Float32 clock.
  // Compare at the clock's precision. Keep full pointer time for interpolation.
  const single = time instanceof Float32Array
  const key = single ? Math.fround(at) : at
  if (!Number.isFinite(key) || key < time[0] || key > time[time.length - 1]) return null
  let lo = 0,
    hi = time.length - 1
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    if (time[mid] < key) lo = mid + 1
    else hi = mid
  }
  if (time[lo] === key) return { from: lo, to: lo, alpha: 0 }
  const from = lo - 1
  if (!(time[from] < at && at < time[lo]) || !Number.isFinite(time[lo] - time[from])) return null
  const start = time[from],
    end = time[lo]
  // Compare absolute timestamps before division. The clock may start far from zero.
  const epsilon = single ? 2 ** -23 : Number.EPSILON
  const tolerance = epsilon * Math.max(Math.abs(start), Math.abs(end))
  const midpoint = Math.abs(at - start - (end - at)) <= 2 * tolerance
  return { from, to: lo, alpha: midpoint ? 0.5 : (at - start) / (end - start) }
}

/** A recorded value always comes from a real sample. Ties favor the earlier one. */
export function nearestSample(time: ArrayLike<number>, at: number) {
  const span = sampleSpan(time, at)
  if (!span) return -1
  return span.alpha <= 0.5 ? span.from : span.to
}

export type SignalRange = readonly [number, number]

/** Resolve raw extrema first. An empty channel contributes no artificial
 * zero, and a constant one must not add padding to its whole group. */
function extent(row: WaterfallSignal): SignalRange | undefined {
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
  return min === Infinity ? undefined : [min, max]
}

function fit(range?: SignalRange): SignalRange {
  if (!range) return [0, 1]
  const [lo, hi] = range
  return lo === hi ? [lo - 1, hi + 1] : range
}

/** Include hidden siblings and commands before projecting the tree to the
 * current filter and disclosure state. A shared key never mixes units. */
export function signalScales(
  signals: readonly WaterfallSignal[],
  groups: readonly WaterfallGroup[]
) {
  const known = new Set(groups.map((g) => g.id))
  const extents = new Map<string, SignalRange>()
  const keys = new Map<string, string>()
  for (const s of signals) {
    const key =
      typeof s.scaleGroup === 'string'
        ? ['shared', s.scaleGroup]
        : s.scaleGroup !== false && s.parentId != null && known.has(s.parentId)
          ? ['group', s.parentId]
          : ['signal', s.id]
    const id = JSON.stringify([...key, s.unit ?? ''])
    keys.set(s.id, id)
    const limits = extent(s)
    if (!limits) continue
    const prev = extents.get(id)
    extents.set(id, prev ? [Math.min(prev[0], limits[0]), Math.max(prev[1], limits[1])] : limits)
  }
  // A pair of declared limits can be the same object even across units.
  // Carry the scale key explicitly instead of inferring it from tuple identity.
  const result = new Map<string, { key: string; range: SignalRange }>()
  for (const [row, key] of keys) {
    result.set(row, { key, range: fit(extents.get(key)) })
  }
  return result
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
