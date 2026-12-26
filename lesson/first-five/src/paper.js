// Remove just the connected paper, leaving white interiors (eyes, paper
// costume, lettering) inside an ink contour. The input pixels never change.
export function removeGround(data, w, h, tolerance, mode = 'paper', seed = null) {
  const n = w * h,
    marked = new Uint8Array(n),
    stack = new Int32Array(n)
  const result = new Uint8ClampedArray(data)
  if (tolerance <= 0) return result
  let end = 0
  const red = seed !== null ? data[seed * 4] : 0,
    green = seed !== null ? data[seed * 4 + 1] : 0,
    blue = seed !== null ? data[seed * 4 + 2] : 0
  function enter(i, r, g, b) {
    if (marked[i]) return
    const j = i * 4,
      x = data[j],
      y = data[j + 1],
      z = data[j + 2]
    const accepted =
      mode === 'paper'
        ? Math.min(x, y, z) >= 255 - tolerance &&
          Math.max(x, y, z) - Math.min(x, y, z) < Math.max(22, tolerance * 0.6)
        : (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2 < tolerance ** 2 * 2.3
    if (!accepted && data[j + 3] > 8) return
    marked[i] = 1
    stack[end++] = i
    result[j + 3] = 0
  }
  if (seed !== null) enter(seed, red, green, blue)
  else {
    // Only treat a boundary band close in colour to a corner as background.
    for (const c of [0, w - 1, n - w, n - 1]) {
      const j = 4 * c
      const test = (i) => enter(i, data[j], data[j + 1], data[j + 2])
      for (let x = 0; x < w; x++) {
        test(x)
        test(n - w + x)
      }
      for (let y = 0; y < h; y++) {
        test(y * w)
        test(y * w + w - 1)
      }
    }
  }
  for (let q = 0; q < end; q++) {
    const i = stack[q],
      j = i * 4
    const r = seed === null ? data[j] : red,
      g = seed === null ? data[j + 1] : green,
      b = seed === null ? data[j + 2] : blue
    if (i >= w) enter(i - w, r, g, b)
    if (i < n - w) enter(i + w, r, g, b)
    if (i % w > 0) enter(i - 1, r, g, b)
    if (i % w < w - 1) enter(i + 1, r, g, b)
  }
  return result
}
export function dataRect(data, w, h) {
  let l = w,
    t = h,
    r = -1,
    b = -1
  for (let j = 3; j < data.length; j += 4) {
    if (data[j] < 100) continue
    const i = j >> 2,
      x = i % w,
      y = Math.floor(i / w)
    if (x < l) l = x
    if (x > r) r = x
    if (y < t) t = y
    if (y > b) b = y
  }
  return r < l || b < t ? null : [l, t, r - l + 1, b - t + 1]
}
