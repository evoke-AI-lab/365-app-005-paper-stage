// Peak magnitudes of the actual recording, with silent padding to put both takes on
// a common seconds axis. No alignment, word recognition, emotion or pitch estimates.
export function peaks(pcm, rate, span, limit, bins) {
  const out = new Float32Array(bins)
  const size = Math.min(pcm.length, Math.ceil(limit * rate)),
    units = span * rate
  for (let i = 0; i < size && i < units; i++) {
    const k = Math.floor((i * bins) / units),
      a = Math.abs(pcm[i])
    if (a > out[k]) out[k] = a
  }
  return out
}
export function excerpt(mark, end) {
  const point = Math.min(Math.max(mark, 0), end)
  return [Math.max(0, point - 0.6), Math.min(point + 0.6, end)]
}
