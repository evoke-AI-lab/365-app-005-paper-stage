import { frameAt } from '../../first-five/src/timeline.js'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (t) => t * t * (3 - 2 * t)
export const wide = () => ({
  mode: 'wide',
  fit: true,
  who: 0,
  power: 1.62,
  keys: [
    [640, 360, 1],
    [640, 360, 1.25],
    [640, 360, 1.6],
  ],
})
export const lensName = { wide: '全景', push: '推近', track: '跟拍', free: '自訂' }
export function safeFrame([x, y, z]) {
  const power = clamp(z, 1, 2.5)
  return [clamp(x, 640 / power, 1280 - 640 / power), clamp(y, 360 / power, 720 - 360 / power), power]
}
export function focusAt(s, t, lens = s.lens) {
  if (!lens || lens.mode === 'wide') return [640, 360, 1]
  const p = clamp(t / s.duration, 0, 1)
  if (lens.mode === 'free') {
    const a = p > 0.5 ? 1 : 0,
      v = smooth(p * 2 - a)
    return safeFrame(lens.keys[a].map((q, i) => q + (lens.keys[a + 1][i] - q) * v))
  }
  const tr = s.tracks[lens.who] || s.tracks[0]
  const span = Math.min(s.duration * 0.12, 0.42)
  const sample = (offset) => frameAt(tr, clamp(t + span * offset, 0, s.duration))
  const a = sample(-1),
    b = sample(-0.5),
    c = sample(0),
    d = sample(0.5),
    e = sample(1)
  const avg = (k) => (a[k] + b[k] * 2 + c[k] * 3 + d[k] * 2 + e[k]) / 9
  const zoom = lens.mode === 'track' ? lens.power : 1 + (lens.power - 1) * smooth(p)
  return safeFrame([avg('x'), avg('y') + 23 / zoom, zoom])
}
// Perspective on parallel paper planes. Film gate 1280 × 720, initial lens distance 1420.
// Positive depth is toward the audience. A layer is composed at unit zoom once, then
// projected using its own subject distance for both pan and magnification.
export function planeFor(camera, depth = 0) {
  const [x, y, zoom] = camera
  const d = 1420 - depth,
    k = 1420 / zoom - depth
  const scale = d / k,
    pan = 1420 / k
  return { scale, tx: 640 * (1 - scale) + (640 - x) * pan, ty: 360 * (1 - scale) + (360 - y) * pan }
}
export function editPass(output, source, time, p, duration, radius = 0.65) {
  const old = frameAt(source, time)
  const a = Math.max(0, time - radius),
    b = Math.min(duration, time + radius)
  const samples = new Set([time, a, b, ...source.frames.map((f) => f.at)])
  for (let k = 1; k <= 3; k++) {
    samples.add(time - ((time - a) * k) / 4)
    samples.add(time + ((b - time) * k) / 4)
  }
  // The original validator permits up to 1500 frames. Never drop a boundary frame.
  if (samples.size > 1500) return false
  output.frames = Array.from(samples)
    .sort((a, b) => a - b)
    .map((t) => {
      const q = frameAt(source, t)
      q.at = t
      if (t === time) return { ...structuredClone(p), at: t }
      if (t < a || t > b) return q
      const weight = 0.5 * (1 + Math.cos((Math.PI * (time - t)) / radius))
      q.x = clamp(q.x + (p.x - old.x) * weight, 0, 1280)
      q.y = clamp(q.y + (p.y - old.y) * weight, 0, 720)
      q.angles = q.angles.map((v, i) => clamp(v + (p.angles[i] - old.angles[i]) * weight, -7, 7))
      return q
    })
  return true
}
export function demoGlass(film) {
  const types = ['track', 'wide', 'push']
  film.shots.forEach((s, i) => {
    s.lens = { ...wide(), mode: types[i] || 'wide', power: i === 0 ? 1.26 : 1.59 }
  })
}
