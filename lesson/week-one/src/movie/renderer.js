import { pad, face, photoOf } from '../local-studio.js'
import { paperAssets } from '../../../first-five/src/stage.js'
import { stageFrame } from '../playhouse.js'
import { readySheets, sticker } from '../sticker-book.js'
import { names } from '../intent.js'
import { drawingImage } from './drawing.js'
import { active, current, frameTime, clamp, pose, isAudio, isScene, scenes, atTime, lane } from './model.js'
import postcards from '../../art/play/postcards.webp'
import airplane from '../../art/play/sky.webp'

const { drawActor, backdrops } = paperAssets()
const sets = new Map(),
  drawings = new WeakMap()
export const titles = {
  tram: '電車夜遊',
  market: '街市早晨',
  sea: '海旁吹風',
  city: '城市漫遊',
  hill: '迎風山徑',
  reading: '午後小貓',
  sky: '星空之旅',
}
export const actors = [
  { art: 'fish', kind: 'actor', name: '小金魚' },
  { art: 'robot', kind: 'actor', name: '小機械人' },
  ...[16, 17, 18, 19, 20, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 22].map((art) => ({
    art,
    kind: 'sticker',
    name: names[art],
  })),
]
export const stickerGroups = [
  actors,
  ...[0, 32, 48, 64].map((i) =>
    Array.from({ length: 16 }, (_, j) => ({ art: i + j, kind: 'sticker', name: names[i + j] })),
  ),
]
export const places = Object.entries(titles).map(([art, name]) => ({ art, kind: 'set', name }))
export const cards = [
  ['sub', '一句對白', '等等我！', '#fff9eb'],
  ['title', '片頭大字', '我的小電影', '#ffd359'],
  ['talk', '對話框', '你好！', '#1d253b'],
  ['note', '小字條', '好主意！', '#1d253b'],
].map(([style, name, text, color]) => ({ kind: 'text', name, text, color, style }))

export async function readyArt() {
  const [im, sky] = await Promise.all([photoOf(postcards), photoOf(airplane), readySheets()])
  sets.set('sky', sky)
  for (const [i, id] of ['city', 'hill', 'reading'].entries()) {
    const h = Math.floor(im.height / 3),
      c = pad(im.width, h - 12)
    c.getContext('2d').drawImage(im, 0, -(i * h + 6))
    sets.set(id, c)
  }
}
export function fit(g, image, x, y, w, h, mode = 'fit') {
  if (!image) return
  const ix = image.videoWidth || image.width,
    iy = image.videoHeight || image.height
  if (!ix || !iy) return
  const s = (mode === 'fill' ? Math.max : Math.min)(w / ix, h / iy)
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.drawImage(image, x + (w - ix * s) / 2, y + (h - iy * s) / 2, ix * s, iy * s)
  g.restore()
}
const captionLayouts = new WeakMap()
function textInfo(g, c) {
  const style = c.style
  const font = style === 'title' ? 88 : style === 'sub' ? 49 : 55
  const max = style === 'title' ? 1190 : style === 'sub' ? 1150 : 870
  g.font = '800 ' + font + 'px ' + face
  const saved = captionLayouts.get(c)
  if (saved && saved.text === c.text && saved.style === style) return saved
  let lines = []
  for (const line of c.text.split('\n')) {
    let str = ''
    for (const ch of line) {
      if (str && g.measureText(str + ch).width > max) {
        lines.push(str)
        str = ''
      }
      str += ch
    }
    lines.push(str)
  }
  const boxW = Math.max(...lines.map((l) => g.measureText(l).width), 40) + 74
  const step = font * 1.23,
    boxH = step * lines.length + 28
  const scale = Math.min(1, 640 / boxH)
  const layout = { text: c.text, style, step, lines, boxW, boxH, scale }
  captionLayouts.set(c, layout)
  return layout
}
// Derive the on-screen position without changing a saved clip. Preview, hit
// testing, selection, PNG and movie frames all use the same safe rectangle.
export function screenPose(c, t) {
  const p = pose(c, t)
  if (c.kind !== 'text') return p
  const [w, h] = dims(c)
  const angle = p.rot * Math.PI / 180
  const cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle))
  const halfH = h / 2 + (c.style === 'talk' ? 36 * textInfo(ruler, c).scale : 0)
  const dx = cos * w / 2 + sin * halfH, dy = sin * w / 2 + cos * halfH
  p.z = Math.min(p.z, 624 / dx, 344 / dy)
  const mx = 16 + dx * p.z, my = 16 + dy * p.z
  p.x = clamp(p.x, mx, 1280 - mx)
  p.y = clamp(p.y, my, 720 - my)
  return p
}
function caption(g, c) {
  const { step, lines, boxW: w, boxH: h, scale } = textInfo(g, c)
  const talk = c.style === 'talk',
    title = c.style === 'title',
    sub = c.style === 'sub'
  // Use a contrasting backing even when a child chooses dark blue on a subtitle.
  const rgb = parseInt(c.color.slice(1), 16)
  const linear = (v) => v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4
  const light = 0.2126 * linear(rgb >> 16) + 0.7152 * linear((rgb >> 8) & 255) + 0.0722 * linear(rgb & 255) > 0.22
  g.scale(scale, scale)
  g.save()
  g.shadowColor = '#080e24a8'
  g.shadowOffsetY = 6
  g.shadowBlur = 12
  if (!title) {
    g.fillStyle = light ? '#0f172df5' : talk || sub ? '#fffef6' : '#ffdd85'
    g.beginPath()
    g.roundRect(-w / 2, -h / 2, w, h, talk ? 38 : sub ? 22 : 6)
    if (talk) {
      g.moveTo(-w * 0.2, h / 2 - 3)
      g.lineTo(-w * 0.29, h / 2 + 36)
      g.lineTo(-w * 0.07, h / 2 - 3)
    }
    g.fill()
  }
  g.restore()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineWidth = title ? 14 : 4
  g.strokeStyle = light ? '#10182e' : '#fffef6'
  g.fillStyle = c.color
  lines.forEach((line, i) => {
    const v = (i - (lines.length - 1) / 2) * step + 2
    g.strokeText(line, 0, v)
    g.fillText(line, 0, v)
  })
}
function art(c, media, poster = false) {
  if (c.kind === 'sticker') return sticker(c.art)
  if (c.kind === 'set') return sets.get(c.art) || backdrops.get(c.art)
  if (c.kind === 'drawing') {
    if (!drawings.has(c.drawing)) drawings.set(c.drawing, drawingImage(c.drawing))
    return drawings.get(c.drawing)
  }
  // Library items carry their own ID. Timeline clips refer to it as art.
  return poster ? media?.metadata(c.art ?? c.id)?.poster : media?.imageFor(c)
}
const ruler = pad(1).getContext('2d')
export function dims(c, media) {
  if (c.kind === 'text') {
    const { boxW, boxH, scale } = textInfo(ruler, c)
    return [scale * boxW, scale * boxH]
  }
  if (c.kind === 'actor') return c.art === 'fish' ? [410, 364] : [254, 350]
  if (c.kind === 'sticker') return [272, 272]
  const img = art(c, media, true)
  if (!img) return [420, 320]
  const scale =
    c.kind === 'drawing'
      ? Math.min(465 / img.width, 380 / img.height)
      : Math.min(540 / img.width, 440 / img.height)
  return [img.width * scale, img.height * scale]
}
export function localPoint(p, x, y) {
  const a = (p.rot * Math.PI) / 180,
    u = x - p.x,
    v = y - p.y,
    z = Math.max(0.01, p.z)
  return [(u * Math.cos(a) + v * Math.sin(a)) / z, (v * Math.cos(a) - u * Math.sin(a)) / z]
}
export function hit(c, t, x, y, media) {
  const [a, b] = localPoint(screenPose(c, t), x, y),
    [w, h] = dims(c, media)
  return Math.abs(a) < w / 2 + 12 && Math.abs(b) < h / 2 + 12
}
function layer(g, c, p, media, poster = false) {
  g.save()
  g.globalAlpha *= clamp(p.alpha, 0, 1)
  g.translate(p.x, p.y)
  g.rotate((p.rot * Math.PI) / 180)
  g.scale(p.z * (p.flip ? -1 : 1), p.z)
  if (c.kind === 'actor') {
    const t = p.phase,
      k = Math.sin(t),
      q = Math.sin(t * 0.77 - 0.6)
    drawActor(
      g,
      c.art,
      {
        x: c.art === 'fish' ? 23 : 0,
        y: c.art === 'fish' ? -18 : -10,
        z: 1,
        rot: 0,
        flip: 1,
        angles: c.art === 'fish' ? [k * 0.6, -k * 0.7, q * 0.23] : [k * 0.5, -k * 0.7],
      },
      false,
      1,
    )
  } else if (c.kind === 'text') caption(g, c)
  else {
    const [w, h] = dims(c, media)
    g.shadowColor = '#0a0a2259'
    g.shadowOffsetY = 7
    g.shadowBlur = 10
    fit(g, art(c, media, poster), -w / 2, -h / 2, w, h)
  }
  g.restore()
}
export function thumb(canvas, c, media) {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  g.clearRect(0, 0, w, h)
  if (!c) return
  if (c.kind === 'color') {
    g.fillStyle = c.color
    g.fillRect(0, 0, w, h)
  } else if (c.kind === 'set' || isScene(c) || c.kind === 'image' || c.kind === 'video')
    fit(g, art(c, media, true), 0, 0, w, h, 'fill')
  else if (!isAudio(c)) {
    const [a, b] = dims(c, media)
    layer(
      g,
      c,
      { x: w / 2, y: h / 2, rot: 0, z: Math.min((w - 6) / a, (h - 6) / b), alpha: 1, phase: 0.82 },
      media,
      true,
    )
  }
}
export function movieRenderer(media) {
  const back = pad(1280, 720)
  function scene(g, c, t) {
    const local = frameTime(c, t)
    g.save()
    if (c.transition === 'zoom') {
      const s = 1 + 0.19 * clamp(local / c.span, 0, 1)
      g.translate(640, 360)
      g.scale(s, s)
      g.translate(-640, -360)
    }
    if (c.kind === 'set' && backdrops.has(c.art)) {
      stageFrame(back, { bg: c.art, tracks: [], duration: c.span }, [], -1, 1, false, local)
      g.drawImage(back, 0, 0)
    } else if (c.kind === 'color') {
      g.fillStyle = c.color
      g.fillRect(0, 0, 1280, 720)
    } else {
      g.fillStyle = '#111526'
      g.fillRect(0, 0, 1280, 720)
      fit(g, art(c, media), 0, 0, 1280, 720, c.fit || 'fill')
    }
    g.restore()
  }
  return function render(canvas, p, time) {
    const g = canvas.getContext('2d'),
      t = current(p, time)
    g.save()
    g.scale(canvas.width / 1280, canvas.height / 720)
    g.fillStyle = '#161d30'
    g.fillRect(0, 0, 1280, 720)
    if (!lane(p, 'scene').off) {
      const shots = scenes(p),
        bg = shots.find((c) => atTime(c, t))
      if (bg) {
        g.save()
        if (['wipe', 'fade'].includes(bg.transition)) {
          const f = clamp(frameTime(bg, t) / Math.min(0.55, bg.span / 2), 0, 1)
          if (f < 1) {
            const prev = shots[shots.indexOf(bg) - 1]
            if (prev && prev.kind !== 'video') scene(g, prev, bg.start - 0.001)
            if (bg.transition === 'fade') g.globalAlpha = f
            else {
              g.beginPath()
              g.rect(0, 0, 1280 * f * f * (3 - 2 * f), 720)
              g.clip()
            }
          }
        }
        scene(g, bg, t)
        g.restore()
      }
    }
    for (const c of active(p, t).reverse()) if (!isAudio(c) && !isScene(c)) layer(g, c, screenPose(c, t), media)
    g.restore()
  }
}
