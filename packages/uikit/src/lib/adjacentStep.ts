/** Return the first grid point in this direction, including a short final interval.
 * The value may have come from continuous scrubbing or a clock between frames. */
export function adjacentStep(
  value: number,
  direction: -1 | 1,
  step: number,
  min: number,
  max: number
) {
  if (!(step > 0) || !Number.isFinite(step)) return value
  const position = (value - min) / step
  // Treat a value one rounding error from a grid point as already there.
  const tolerance = 4 * Number.EPSILON * Math.max(1, Math.abs(position))
  const index =
    direction > 0 ? Math.floor(position + tolerance) + 1 : Math.ceil(position - tolerance) - 1
  const next = min + Number((index * step).toPrecision(15))
  return Math.max(min, Math.min(max, next))
}
