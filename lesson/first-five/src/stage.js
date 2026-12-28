import { canvas, imageOf, ensure } from './ui.js'
import tram from '../art/tram.webp'
import market from '../art/market.webp'
import sea from '../art/sea.webp'
export const W = 1280,
  H = 720
export const sets = { tram, market, sea },
  labels = { tram: '電車夜遊', market: '街市早晨', sea: '海旁吹風' }
const backdrops = new Map(),
  figs = new Map()
export async function loadStage() {
  await Promise.all(Object.entries(sets).map(async ([id, src]) => backdrops.set(id, await imageOf(src))))
  figs.set('fish', handmade(false))
  figs.set('robot', handmade(true))
}
// A restored 2D canvas can have a valid context but an empty backing store.
// These two bodies always have an opaque centre. Never regenerate user art.
export function restorePuppets() {
  for (const id of ['fish', 'robot']) {
    const body = figs.get(id)?.body
    const g = body?.getContext('2d')
    if (!g || g.isContextLost?.() || !g.getImageData(480, 360, 1, 1).data[3]) {
      figs.set(id, handmade(id === 'robot'))
    }
  }
}
function handmade(robot) {
  let seed = 29817
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function make(fn) {
    const c = canvas(960, 820),
      g = c.getContext('2d')
    g.scale(2, 2)
    g.translate(240, 180)
    g.lineJoin = g.lineCap = 'round'
    function shape(path, paint, width = 3) {
      const p = new Path2D(path)
      g.save()
      g.fillStyle = '#fffaed'
      g.lineWidth = width + 10
      g.strokeStyle = '#fff5db'
      g.stroke(p)
      g.fill(p)
      g.fillStyle = paint
      g.fill(p)
      g.save()
      g.clip(p)
      for (let j = 0; j < 750; j++) {
        const x = rand() * 510 - 255,
          y = rand() * 430 - 180
        g.lineWidth = 0.6 + 2 * rand()
        g.strokeStyle = rand() > 0.24 ? 'rgba(255,251,210,.28)' : 'rgba(69,35,17,.14)'
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x - 41 - rand() * 25, y + 50)
        g.stroke()
      }
      g.restore()
      g.lineWidth = width
      g.strokeStyle = '#452e25'
      g.stroke(p)
      g.restore()
    }
    function dot(x, y, r, fill) {
      g.beginPath()
      g.arc(x, y, r, 0, 2 * Math.PI)
      g.fillStyle = fill
      g.fill()
    }
    fn(shape, dot, g)
    return c
  }
  const pieces = []
  function part(pin, handle, fn) {
    pieces.push({ pin, handle, layer: make(fn) })
  }
  if (!robot) {
    for (const [x, color] of [
      [-47, '#ffc51c'],
      [52, '#f33e30'],
    ]) {
      part([x, 57], [x + 19, 183], (shape, dot, g) => {
        g.translate(x, 0)
        shape('M -8 45 L 8 45 10 165 -8 167 Z', '#2348a7')
        shape('M -16 130 L 18 131 L 18 162 Q 64 155 61 191 L -18 190 Z', color, 4)
        g.strokeStyle = '#463324'
        g.lineWidth = 3
        g.beginPath()
        g.moveTo(-14, 181)
        g.lineTo(59, 182)
        g.stroke()
      })
    }
    part([-104, 1], [-194, -11], (shape, dot, g) => {
      shape('M-90 4 C-145 -86 -256 -86 -207 -17 L-163 1 C-247 4 -224 115 -90 4Z', '#ed392c', 5)
      g.strokeStyle = '#722311'
      g.lineWidth = 3
      g.stroke(new Path2D('M-120 1 L-184 -34 M-134 12 L-185 33'))
    })
  } else {
    for (const x of [-90, 90]) {
      part([x, -10], [x, 132], (shape, dot, g) => {
        g.translate(x, 0)
        shape('M-13 -19 L13 -19 12 97 25 116 8 140 -24 128 -12 92Z', '#ee8730')
        dot(0, 53, 13, '#ffc663')
      })
    }
  }
  const body = make((shape, dot, g) => {
    if (robot) {
      shape('M-31 52 H31 V150 H71 V177 H-71 V150 H-31Z', '#6897a5')
      shape('M-92 -30 H92 L76 112 H-76Z', '#f0ab25')
      shape('M-8 -82 H8 V-135 H-8Z', '#d95136')
      dot(0, -136, 16, '#f85f45')
      shape('M-99 -109 L98 -108 98 2 -99 2Z', '#54cbbf', 4)
      for (const x of [-44, 46]) {
        dot(x, -55, 23, '#fffad2')
        dot(x + 6, -54, 11, '#252637')
      }
      dot(0, 54, 25, '#fc5555')
      return
    }
    shape('M-89 -39 C-188 -166 -63 -146 10 -65Z', '#10bcb8', 4)
    shape('M11 -62 L-1 -145 43 -111 68 -153 89 -108 137 -128 111 -41Z', '#ffbf13', 4)
    shape('M-139 2 Q-16 -149 164 -21 L140 -3 168 12 Q-5 168 -139 2Z', '#fc7614', 5)
    g.lineWidth = 4
    g.strokeStyle = '#753812'
    g.stroke(
      new Path2D(
        'M49 -61 Q21 -6 55 63 M134 -1 L116 9 M-66 -8 Q-79 4 -63 18 M-33 -11 Q-46 3 -31 14 M-6 -16 Q-16 4 -3 11',
      ),
    )
    dot(88, -24, 29, '#392618')
    dot(88, -24, 25, '#fff7de')
    dot(94, -24, 16, '#171a28')
    dot(99, -30, 5, '#fffef8')
    dot(101, 10, 9, '#ec5341')
  })
  return { body, pieces, scale: 1, ox: 240, oy: 180 }
}
export function lasso(g, pts) {
  g.beginPath?.()
  g.moveTo(...pts[0])
  for (const [x, y] of pts.slice(1)) g.lineTo(x, y)
  g.closePath()
}
export async function paperFigure(actor) {
  const img = await imageOf(actor.img)
  ensure(img.width <= 1100 && img.height <= 1100)
  const body = canvas(img.width, img.height),
    g = body.getContext('2d')
  g.drawImage(img, 0, 0)
  const ox = img.width / 2,
    oy = img.height / 2,
    scale = Math.min(385 / img.width, 413 / img.height)
  const pieces = actor.parts.map((part) => {
    const layer = canvas(img.width, img.height),
      p = layer.getContext('2d')
    p.save()
    lasso(p, part.path)
    p.clip()
    p.drawImage(body, 0, 0)
    p.restore()
    g.save()
    g.globalCompositeOperation = 'destination-out'
    lasso(g, part.path)
    g.fill()
    g.restore()
    const map = ([x, y]) => [(x - ox) * scale, (y - oy) * scale]
    return { pin: map(part.pin), handle: map(part.handle), layer }
  })
  return { body, pieces, ox: ox * scale, oy: oy * scale, scale }
}
export async function prepActors(actors) {
  const out = new Map()
  for (const a of actors) out.set(a.id, await paperFigure(a))
  for (const k of figs.keys()) if (!['fish', 'robot'].includes(k)) figs.delete(k)
  for (const [key, val] of out) figs.set(key, val)
}
export const getActor = (id) => figs.get(id)
const rotate = (x, y, t) => [x * Math.cos(t) - y * Math.sin(t), y * Math.cos(t) + x * Math.sin(t)]
function handles(f, p) {
  return f.pieces.map(({ pin: [a, b], handle: [x, y] }, i) => {
    const [dx, dy] = rotate(x - a, y - b, p.angles[i])
    return [dx + a, dy + b]
  })
}
export function local(p, x, y) {
  const v = rotate(x - p.x, y - p.y, -p.rot)
  return [v[0] / (p.z * p.flip), v[1] / p.z]
}
export function hitPose(actor, p, x, y, rad) {
  const f = figs.get(actor)
  const [px, py] = local(p, x, y)
  const k = handles(f, p).findIndex(([a, b]) => Math.hypot(px - a, py - b) < rad / p.z)
  if (k !== -1) return k
  const touch = (layer, a, b) => {
    const x = ((a + f.ox) * layer.width) / (2 * f.ox),
      y = ((b + f.oy) * layer.height) / (2 * f.oy)
    return (
      x >= 0 &&
      y >= 0 &&
      x < layer.width &&
      y < layer.height &&
      layer.getContext('2d').getImageData(Math.floor(x), Math.floor(y), 1, 1).data[3] > 20
    )
  }
  for (let i = f.pieces.length - 1; i >= 0; i--) {
    const {
        pin: [a, b],
        layer,
      } = f.pieces[i],
      v = rotate(px - a, py - b, -p.angles[i])
    if (touch(layer, a + v[0], b + v[1])) return i
  }
  return touch(f.body, px, py) ? -1 : null
}
export function jointAngle(id, p, i, x, y) {
  const [px, py] = local(p, x, y),
    {
      pin: [a, b],
      handle: [c, d],
    } = figs.get(id).pieces[i]
  const theta = Math.atan2(py - b, px - a) - Math.atan2(d - b, c - a)
  return Math.atan2(Math.sin(theta), Math.cos(theta))
}
function drawActor(g, id, p, active, grip) {
  const f = figs.get(id)
  if (!f) return
  g.save()
  g.translate(p.x, p.y)
  g.rotate(p.rot)
  g.scale(p.z * p.flip, p.z)
  const put = (layer) => g.drawImage(layer, -f.ox, -f.oy, f.ox * 2, f.oy * 2)
  g.shadowColor = '#1c0b063f'
  g.shadowBlur = 7
  g.shadowOffsetY = 6
  function parts() {
    f.pieces.forEach(({ pin: [a, b], layer }, i) => {
      g.save()
      g.translate(a, b)
      g.rotate(p.angles[i])
      g.translate(-a, -b)
      put(layer)
      g.restore()
    })
  }
  if (id === 'fish' || id === 'robot') {
    parts()
    put(f.body)
  } else {
    put(f.body)
    parts()
  }
  g.shadowBlur = 0
  g.shadowOffsetY = 0
  g.shadowColor = 'transparent'
  if (active) {
    const k = grip / p.z
    handles(f, p).forEach(([x, y], i) => {
      const [a, b] = f.pieces[i].pin
      g.lineWidth = 2.3 * k
      g.strokeStyle = '#ffedba'
      g.setLineDash([6 * k, 6 * k])
      g.beginPath()
      g.moveTo(a, b)
      g.lineTo(x, y)
      g.stroke()
      g.setLineDash([])
      for (const [cx, cy, r] of [
        [x, y, 11],
        [a, b, 6],
      ]) {
        g.beginPath()
        g.arc(cx, cy, r * k, 0, Math.PI * 2)
        g.fillStyle = '#f7ab17'
        g.fill()
        g.lineWidth = 3 * k
        g.strokeStyle = '#fff'
        g.stroke()
      }
    })
  }
  g.restore()
}
function curtain(g) {
  for (const side of [0, 1]) {
    g.save()
    if (side) {
      g.translate(W, 0)
      g.scale(-1, 1)
    }
    const path = new Path2D('M0 0 H222 C174 142 118 241 45 316 Q73 457 108 720 H0 Z')
    const grad = g.createLinearGradient(0, 0, 119, 17)
    ;[
      '#590e12',
      '#a32121',
      '#731418',
      '#d1432c',
      '#8b1716',
      '#5d1014',
      '#b52724',
      '#640e14',
      '#b42b1f',
    ].forEach((z, i) => grad.addColorStop(i / 8, z))
    g.fillStyle = grad
    g.shadowColor = '#300c0f66'
    g.shadowBlur = 19
    g.fill(path)
    g.lineWidth = 4
    g.strokeStyle = '#e5aa52'
    g.stroke(path)
    g.strokeStyle = '#f1bb51'
    g.lineWidth = 8
    g.stroke(new Path2D('M0 319 Q37 309 52 309 L70 370'))
    g.restore()
  }
}
export function renderStage(canvas, shot, poses, active = -1, grip = 1, caption = true) {
  const g = canvas.getContext('2d')
  g.save()
  g.scale(canvas.width / W, canvas.height / H)
  g.drawImage(backdrops.get(shot.bg), 0, 0, W, H)
  if (shot.bg === 'tram') curtain(g)
  shot.tracks.forEach((track, i) => drawActor(g, track.actor, poses[i], i === active, grip))
  if (caption && shot.line.trim()) {
    const txt = shot.line.trim().replace(/\s/g, ' ')
    g.font = '650 36px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const width = Math.min(1150, g.measureText(txt).width) + 60
    g.fillStyle = '#0d2233da'
    g.beginPath()
    g.roundRect((1280 - width) / 2, 621, width, 70, 19)
    g.fill()
    g.fillStyle = '#fff'
    g.fillText(txt, 640, 658, 1150)
  }
  g.restore()
}

// Reuse the same articulated drawings and scene art in the Week 01 camera renderer.
export const paperAssets = () => ({ drawActor, backdrops })
