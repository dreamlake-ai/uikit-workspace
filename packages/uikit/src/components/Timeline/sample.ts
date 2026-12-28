/** Snap a playhead to the nearest recorded sample, clamping to the recorded
 * interval when a live timeline and the recording have different durations.
 * Assumes sorted, finite sample times. Ties use the earlier frame. */
export function nearestTimelineSample(times: ArrayLike<number>, time: number): number | null {
  if (!times.length || !Number.isFinite(time)) return null;
  let lo = 0;
  let hi = times.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (times[mid]! < time) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && time - times[lo - 1]! <= times[lo]! - time ? lo - 1 : lo;
}
