export interface RulerMark {
  time: number
  label: string
}

/** The line stays at the exact timestamp even when the badge rests against an edge. */
export function layoutRuler(
  marks: readonly RulerMark[],
  width: number,
  percent: (time: number) => number,
  readout?: { time: number; label: string; magnet?: boolean; inset?: number }
) {
  // Allow for the 12px mono face, plus 8px on either side of the text.
  // Reserve the same space when deciding which tick labels can fit.
  const badgeWidth = Math.max(
    64,
    Math.ceil((readout?.label.length ?? 0) * 7.5) + 16 + (readout?.magnet ? 18 : 0)
  )
  const center = (time: number, half: number) =>
    Math.max(half, Math.min(width - half, (width * percent(time)) / 100))
  // Reserve room on both sides for a horizontal pointer, shrinking the
  // inset before the badge on narrow plots.
  const inset = Math.max(0, Math.min(readout?.inset ?? 0, (width - badgeWidth) / 2))
  const at = readout && Number.isFinite(width) ? center(readout.time, badgeWidth / 2 + inset) : -Infinity
  let lastRight = -Infinity
  const ticks = marks.map(({ time, label }) => {
    const x = percent(time)
    if (x < 0 || x > 100) return { time, label: '' }
    if (!Number.isFinite(width)) return { time, label }
    const half = label.length * 3.5 + 4
    const pos = center(time, half)
    if (
      !label ||
      Math.abs(pos - at) < badgeWidth / 2 + half + 4 ||
      pos - half <= lastRight ||
      2 * half > width
    )
      return { time, label: '' }
    lastRight = pos + half + 3
    return { time, label }
  })
  return { ticks, badgeWidth, inset }
}

/** Subdivide regular intervals, including the part left before a short final tick. */
export function minorTicks(
  ticks: readonly number[],
  width: number,
  duration: number,
  step: number
) {
  if (
    ticks.length < 2 ||
    !(duration > 0) ||
    !Number.isFinite(duration) ||
    width <= 0 ||
    !Number.isFinite(width)
  )
    return []
  const interval = ticks[1] - ticks[0]
  if (!(interval > 0) || interval > duration) return []
  const pixels = (width * interval) / duration
  const leading = interval / 10 ** Math.floor(Math.log10(interval))
  const parts = [10, leading === 2 ? 4 : 5, 2].find((n) => pixels / n >= 9 && interval / n >= step)
  if (!parts) return []
  const times = []
  // Bound work by the number of major intervals, including the short tail.
  for (let i = 1; i < ticks.length * parts; i++) {
    if (i % parts === 0) continue
    const time = (i / parts) * interval
    if (time >= duration) break
    if (((duration - time) * width) / duration >= 5) times.push(time)
  }
  return times
}
