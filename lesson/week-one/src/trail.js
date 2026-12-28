// The young puppeteer sets rhythm by tracing. Blend travelled distance and elapsed
// time so a shaky pen stays fluid without removing a deliberate pause.
const limit = (x, a, b) => Math.min(b, Math.max(a, x))
export function simplifyTrail(input) {
  if (input.length <= 2) return input
  const points = [input[0]]
  for (let i = 1; i < input.length - 1; i++) {
    const [a, b, t] = points.at(-1),
      [x, y, z] = input[i]
    if (Math.hypot(x - a, y - b) > 5 || z - t >= 75) points.push(input[i])
  }
  points.push(input.at(-1))
  const curve = points.map(([x, y, t], i) => {
    if (i === 0 || i === points.length - 1) return [x, y, t]
    const [a, b] = points[i - 1],
      [u, v] = points[i + 1]
    return [0.2 * a + 0.6 * x + 0.2 * u, 0.2 * b + 0.6 * y + 0.2 * v, t]
  })
  return curve
}
export function pathRule(points) {
  const src = simplifyTrail(points)
  let len = 0
  const w = src.map(([x, y, t], i) => {
    if (i) len += Math.hypot(x - src[i - 1][0], y - src[i - 1][1])
    return len
  })
  const span = src.at(-1)[2] - src[0][2]
  const time = w.map((v, i) =>
    span <= 100
      ? len
        ? v / len
        : i / (w.length - 1)
      : 0.39 * (len ? v / len : i / (w.length - 1)) + (0.61 * (src[i][2] - src[0][2])) / span,
  )
  return (t) => {
    let i = 1
    while (i < time.length - 1 && t > time[i]) i++
    const k = limit((t - time[i - 1]) / (time[i] - time[i - 1] || 1), 0, 1)
    return [0, 1].map((j) => src[i - 1][j] * (1 - k) + src[i][j] * k)
  }
}
export const paths = {
  leap: (t) => [242 + 798 * t, 416 - 1020 * t * (1 - t)],
  circle: (t) => [644 + 321 * Math.sin(2 * Math.PI * t), 320 + 141 * Math.cos(2 * Math.PI * t)],
  zig: (t) => [236 + 808 * t, 326 + 99 * Math.sin(5 * Math.PI * t)],
  wait: (t) => [
    246 + 782 * (t < 0.26 ? (0.42 * t) / 0.26 : t < 0.62 ? 0.42 : 0.42 + (0.58 * (t - 0.62)) / 0.38),
    338 + 38 * Math.cos(4 * Math.PI * t),
  ],
}
export function goTo(p, x, y) {
  return (t) => [
    p.x + (x - p.x) * t,
    p.y + (y - p.y) * t - 4 * t * (1 - t) * Math.min(100, Math.min(y, p.y) - 128),
  ]
}
// Gait is phased by distance so pauses settle naturally. Interpolate feet in
// opposite directions and keep the paper around each rotation pin.
export function animateTrail(track, duration, base, fn, bounds) {
  const n = Math.round(duration * 24),
    frames = []
  const scale = limit(base.z, 0.34, 1.25),
    marginX = limit(bounds[0] * scale + 12, 80, 290),
    marginY = limit(bounds[1] * scale + 12, 52, 228)
  const sample = (t) => {
    const u = limit(t, 0, 1)
    const [x, y] = fn(u)
    return [limit(x, marginX, 1280 - marginX), limit(y, marginY, 596 - marginY)]
  }
  const raw = Array.from({ length: n + 1 }, (_, i) => sample(i / n))
  let phase = 0,
    facing = base.flip
  for (let i = 0; i <= n; i++) {
    const [x, y] = raw[i],
      prev = raw[Math.max(0, i - 1)],
      a = raw[Math.max(0, i - 3)],
      b = raw[Math.min(n, i + 3)]
    const dx = b[0] - a[0]
    if (dx > 8) facing = 1
    else if (dx < -8) facing = -1
    const len = Math.hypot(x - prev[0], y - prev[1])
    phase += len * 0.033
    const speed = limit(Math.hypot(dx, b[1] - a[1]) / 42, 0, 1)
    const strength = Math.min(1, i / 5, (n - i) / 5)
    const rot =
      limit((b[1] - a[1]) * 0.0029 * facing, -0.245, 0.245) * strength + Math.sin(phase) * 0.028 * speed
    const angles = base.angles.map((v, j) =>
      track.actor === 'fish'
        ? (j === 2 ? 0.275 * Math.sin(phase - 0.73) : 0.58 * (j === 0 ? 1 : -1) * Math.sin(phase)) * speed
        : track.actor === 'robot'
          ? 0.54 * (j ? 1 : -1) * Math.cos(phase) * speed
          : v,
    )
    frames.push({ ...base, flip: facing, x, y, z: scale, rot, at: (duration * i) / n, angles })
  }
  return { ...track, frames }
}
