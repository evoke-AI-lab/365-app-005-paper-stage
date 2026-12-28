import { getActor } from '../../first-five/src/stage.js'
import { frameAt } from '../../first-five/src/timeline.js'
import { focusAt, safeFrame } from './dolly.js'
const edges = new WeakMap()
function contour(img, f) {
  if (edges.has(img)) return edges.get(img)
  const c = document.createElement('canvas')
  const r = Math.min(1, 196 / Math.max(img.width, img.height))
  c.width = Math.max(1, Math.round(img.width * r))
  c.height = Math.max(1, Math.round(img.height * r))
  const { width: w, height: h } = c
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(img, 0, 0, w, h)
  const pixels = g.getImageData(0, 0, w, h).data,
    out = []
  for (let y = 0; y < h; y++) {
    let i = 0,
      j = w - 1
    while (i < w && pixels[4 * (i + y * w) + 3] < 31) i++
    if (i === w) continue
    while (j > i && pixels[4 * (j + y * w) + 3] < 31) j--
    for (const x of [i, j + 1]) out.push([((x * 2) / w - 1) * f.ox, (((y + 0.5) * 2) / h - 1) * f.oy])
  }
  edges.set(img, out)
  return out
}
// Test actual opaque runs after rotating each piece around its own pin.
export function subjectBounds(track, t) {
  const f = getActor(track.actor)
  if (!f) return null
  const p = frameAt(track, t)
  const cos = Math.cos(p.rot) * p.z,
    sin = Math.sin(p.rot) * p.z
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity
  function include(img, a = 0, b = 0, theta = 0) {
    const c = Math.cos(theta),
      s = Math.sin(theta)
    for (const [x, y] of contour(img, f)) {
      const u = ((x - a) * c - (y - b) * s + a) * p.flip,
        v = (x - a) * s + (y - b) * c + b
      const tx = u * cos - v * sin + p.x,
        ty = u * sin + v * cos + p.y
      if (tx < x0) x0 = tx
      if (tx > x1) x1 = tx
      if (ty < y0) y0 = ty
      if (ty > y1) y1 = ty
    }
  }
  include(f.body)
  f.pieces.forEach(({ layer, pin }, i) => include(layer, pin[0], pin[1], p.angles[i]))
  return Number.isFinite(x0) ? { x0, x1, y0, y1 } : null
}
function fit(frame, box) {
  if (!box) return frame
  const { x0, x1, y0, y1 } = box
  const zoom = Math.max(1, Math.min(frame[2], 1244 / (x1 - x0 + 6), 682 / (y1 - y0 + 6)))
  const x = Math.max(x1 - 620 / zoom, Math.min(frame[0], x0 + 620 / zoom))
  const y = Math.max(y1 - 340 / zoom, Math.min(frame[1], y0 + 340 / zoom))
  return safeFrame([x, y, zoom])
}
export function cameraAt(s, t, lens = s.lens, precomputed = null) {
  const f = focusAt(s, t, lens)
  if (!lens?.fit || lens.mode === 'wide') return f
  return fit(f, precomputed || subjectBounds(s.tracks[lens.who] || s.tracks[0], t))
}
// A 12 Hz preflight finds moments to inspect. There is no restriction on deliberate close-ups.
export function checkFrame(s, lens = s.lens) {
  const subject = s.tracks[lens?.who] || s.tracks[0]
  let result = null
  const pieces = Math.ceil(s.duration * 12)
  for (let i = 0; i <= pieces; i++) {
    const t = (s.duration * i) / pieces,
      box = subjectBounds(subject, t)
    if (!box) continue
    const [x, y, k] = cameraAt(s, t, lens, box)
    const { x0, x1, y0, y1 } = box
    const excess = Math.max((x - x0) * k - 640, (x1 - x) * k - 640, (y - y0) * k - 360, (y1 - y) * k - 360)
    // A missed shot takes priority over a more heavily cropped, visible one.
    const absent = x1 <= x - 640 / k || x0 >= x + 640 / k || y1 <= y - 360 / k || y0 >= y + 360 / k
    if (excess > 4 && (!result || (absent !== result.absent ? absent : excess > result.excess))) {
      result = { t, excess, absent, out: x0 < 0 || y0 < 0 || x1 > 1280 || y1 > 720 }
    }
  }
  return result
}
