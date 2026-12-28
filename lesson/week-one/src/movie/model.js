// Seconds are rounded at edit boundaries. The playhead itself can move between frames.
export const LIMIT = 180,
  BLOCK = 4,
  MIN = 0.1,
  MAX_CLIPS = 240,
  MAX_LAYERS = 24
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const sec = (n) => Math.round(n * 1000) / 1000
// MP4 stores the picture duration in whole frames. Use the nearest frame
// because the same 43-frame source can report 1.792 s (picture) or 1.800 s
// (picture plus a short AAC tail), depending on the browser.
export function frameCount(duration, fps) {
  return Math.max(1, Math.round(duration * fps))
}
export const end = (c) => sec(c.start + c.len)
export const length = (p) => Math.max(0, ...p.clips.map(end))
export const atTime = (c, t) => c.start <= t && t < end(c)
export const current = (p, t) => clamp(t, 0, Math.max(0, length(p) - 0.001))
export const lane = (p, id) => p.rows.find((r) => r.id === id)
export const item = (p, id) => p.clips.find((c) => c.id === id)
export const inRow = (p, id) => p.clips.filter((c) => c.row === id).sort((a, b) => a.start - b.start)
export const scenes = (p) => inRow(p, 'scene')
export const sceneEnd = (p) => Math.max(0, ...scenes(p).map(end))
export const visualEnd = (p) => Math.max(0, ...p.clips.filter((c) => !isAudio(c) && !lane(p, c.row)?.off).map(end))
export const active = (p, t) =>
  p.rows
    .filter((r) => !r.off)
    .map((r) => p.clips.find((c) => c.row === r.id && atTime(c, t)))
    .filter(Boolean)
export const isAudio = (c) => ['music', 'fx', 'voice', 'audio'].includes(c?.kind)
export const isScene = (c) => c?.row === 'scene'
export const canOverlay = (c) => c && !isAudio(c) && !isScene(c)
export const hasMedia = (c) => ['video', 'image', 'voice', 'audio'].includes(c.kind)
export const hasTime = (c) => isAudio(c) || c?.kind === 'video'
// A short take uses one full story block. Its media stops at playFor. The
// remaining time is silent, and a video holds its last frame.
export const playLength = (c) => c.playFor ?? c.len
export const frameTime = (c, t) => Math.max(0, t - c.start + c.cut)
// Seek just inside a source frame. At the exact boundary WebKit can decode
// the preceding frame. Leave the sound clock and the edit points untouched.
export function videoTime(c, t, duration = c.source) {
  const at = frameTime(c, t)
  if (!at) return 0
  const last = c.playFor == null ? c.source : Math.min(c.source, c.cut + c.playFor)
  return clamp(at + 0.002, 0, Math.max(0, Math.min(duration, last) - 0.002))
}
export const motions = {
  still: '不動',
  leap: '跳高',
  float: '飄浮',
  spin: '旋轉',
  shake: '搖擺',
  pop: '彈出',
  roll: '滑入',
  wave: '揮手',
  path: '自畫路線',
  puppet: '紙偶動作',
}
export const transitions = { cut: '直接切換', fade: '淡入', wipe: '推入', zoom: '慢慢拉近' }
export const defaultRows = () => [
  { id: 'text', kind: 'layer', name: '文字' },
  { id: 'prop', kind: 'layer', name: '角色' },
  { id: 'scene', kind: 'scene', name: '畫面' },
  { id: 'fx', kind: 'sound', name: '音效' },
  { id: 'music', kind: 'sound', name: '音樂' },
]
let serial = 0
export function uid() {
  return 'u' + Date.now().toString(36) + (++serial).toString(36)
}
export function empty(name = '我的小電影') {
  return { name, rows: defaultRows(), clips: [], files: [] }
}
export function clip(kind, name, row, start, len, props = {}) {
  return {
    id: uid(),
    kind,
    name,
    row,
    start: sec(start),
    len: sec(len),
    cut: 0,
    span: sec(len),
    x: 640,
    y: 360,
    z: 1,
    rot: 0,
    flip: false,
    alpha: 1,
    motion: 'still',
    volume: 1,
    transition: 'cut',
    ...props,
  }
}
export function demoMovie(library = []) {
  const p = empty('金魚追電車')
  const scenes = [
    ['tram', '電車夜遊', '等等我！', 'leap', 630, 353],
    ['market', '街市早晨', '哪裏有海？', 'float', 570, 320],
    ['sea', '海旁吹風', '我回家了！', 'wave', 735, 340],
  ]
  scenes.forEach(([art, title, line, motion, x, y], i) => {
    const start = i * 4
    p.clips.push(
      clip('set', title, 'scene', start, 4, { art, transition: i === 1 ? 'wipe' : i ? 'fade' : 'cut' }),
      clip('actor', '小金魚', 'prop', start, 4, { art: 'fish', motion, x, y, z: 0.91 }),
      clip('text', line, 'text', start + 0.35, 3.3, {
        text: line,
        y: 614,
        style: 'sub',
        color: '#fff9eb',
        motion: 'pop',
      }),
    )
  })
  const score = library.find((a) => a.kind === 'music')
  const effects = library.filter((a) => a.kind === 'fx')
  if (score) p.clips.push(audioClip(score, 0, 12))
  for (const [i, t] of [1.2, 4.4, 8.5].entries()) {
    const a = effects[i * 2]
    if (a) p.clips.push(audioClip(a, t, Math.min(3.2, a.duration)))
  }
  return p
}
export function audioClip(a, t, duration = a.duration) {
  const music = a.kind === 'music'
  return clip(a.kind, a.name, music ? 'music' : 'fx', t, Math.min(duration, a.duration), {
    art: a.id,
    source: a.duration,
    volume: music ? 0.32 : 0.82,
    fade: music ? 0.55 : 0.015,
  })
}
const overlaps = (a, b) => a.start < end(b) && end(a) > b.start
const room = (p, id, c) => !p.clips.some((b) => b.id !== c.id && b.row === id && overlaps(b, c))
export function addRow(p, kind, before, name) {
  if (p.rows.length >= MAX_LAYERS) {
    const spare = p.rows.some((row) => !defaultRows().some((fixed) => fixed.id === row.id) && !p.clips.some((clip) => clip.row === row.id))
    throw Error(spare
      ? '最多 24 層。請移到沒有重疊的位置，或先刪除空白圖層。'
      : '24 層都在使用。請把播放線移到沒有重疊的位置，或先移走片段。')
  }
  const prefix = name || (kind === 'layer' ? '圖層' : '聲音')
  let number = name ? 1 : 1 + p.rows.filter((r) => r.kind === kind).length
  let label = name || prefix + ' ' + number
  while (p.rows.some((r) => r.name === label)) label = prefix + ' ' + ++number
  const row = {
    id: uid(),
    kind,
    name: label,
  }
  const slot = p.rows.findIndex((r) => r.id === before)
  p.rows.splice(slot >= 0 ? slot : kind === 'layer' ? 0 : p.rows.length, 0, row)
  return row
}
export function moveRow(p, from, to) {
  const i = p.rows.findIndex((r) => r.id === from),
    j = p.rows.findIndex((r) => r.id === to)
  if (i < 0 || j < 0 || i === j || p.rows[i].kind === 'scene' || p.rows[i].kind !== p.rows[j].kind) return false
  p.rows.splice(j, 0, p.rows.splice(i, 1)[0])
  return true
}
export function place(p, c, t, row = c.row) {
  if (isScene(c)) throw Error('請在畫面列調換次序。')
  if (!p.clips.includes(c) && p.clips.length >= MAX_CLIPS) throw Error('片段已滿。請先移除一段。')
  const kind = isAudio(c) ? 'sound' : 'layer'
  c.start = sec(clamp(t, 0, LIMIT - c.len))
  if (lane(p, row)?.kind !== kind) row = c.row
  if (!room(p, row, c)) {
    const available = p.rows.find(
      (r) =>
        r.kind === kind &&
        !r.off &&
        room(p, r.id, c) &&
        !(r.id === 'text' && c.kind !== 'text') &&
        !(r.id === 'music' && c.kind !== 'music'),
    )
    row = available?.id || addRow(p, kind, row, c.kind === 'voice' ? '旁白' : null).id
  }
  c.row = row
  lane(p, row).off = false
  if (!p.clips.includes(c)) p.clips.push(c)
  return c
}
// Preserve the local timing of stickers, voices and captions that belong to one scene.
// Beds and clips spanning a cut stay pinned to the movie clock.
export function arrangeScenes(p, ordered, linked = true) {
  let t = 0
  const before = scenes(p),
    shifts = new Map()
  const starts = ordered.map((c) => {
    const old = before.find((b) => b.id === c.id)
    if (old) shifts.set(c.id, sec(t - old.start))
    const next = { ...c, start: t }
    t = end(next)
    return next
  })
  if (t > LIMIT || p.clips.length - before.length + ordered.length > MAX_CLIPS)
    throw Error('影片最長三分鐘，最多 240 個片段。')
  const other = p.clips.filter((c) => !isScene(c))
  if (linked) {
    for (const c of other) {
      const host = before.find((s) => s.start <= c.start && end(c) <= end(s))
      const shift = host && shifts.get(host.id)
      if (!shift || c.kind === 'music') continue
      c.start = sec(clamp(c.start + shift, 0, LIMIT - c.len))
    }
  }
  p.clips = [...starts, ...other]
  for (const c of other) if (!room(p, c.row, c)) place(p, c, c.start)
  return starts
}
export function reorderScene(p, c, index, linked = true) {
  const list = scenes(p).filter((b) => b.id !== c.id)
  list.splice(clamp(index, 0, list.length), 0, c)
  return arrangeScenes(p, list, linked).find((b) => b.id === c.id)
}
export function removeClip(p, c) {
  if (isScene(c))
    arrangeScenes(
      p,
      scenes(p).filter((b) => b.id !== c.id),
    )
  else p.clips.splice(p.clips.indexOf(c), 1)
}
export function split(p, c, t) {
  t = sec(t)
  if (c && c.len < 2 * MIN)
    throw Error('片段太短，至少要有 0.2 秒才能分成兩段。每段最短 0.1 秒。')
  if (!c || t - c.start < MIN - 0.0001 || end(c) - t < MIN - 0.0001)
    throw Error('把播放線移到片段中間，再按「分割」。')
  if (p.clips.length >= MAX_CLIPS) throw Error('片段已滿。請先移除一段。')
  if (c.playFor != null && c.start + c.playFor - t < MIN - 0.0001)
    throw Error('這裏的聲音或影片已經結束。請把播放線往前移。')
  const b = structuredClone(c)
  b.id = uid()
  b.start = t
  b.cut = sec(c.cut + t - c.start)
  b.len = sec(end(c) - t)
  if (c.playFor != null) {
    b.playFor = sec(c.start + c.playFor - t)
    delete c.playFor
  }
  c.len = sec(t - c.start)
  p.clips.push(b)
  return b
}
export function copyClip(p, c) {
  const b = structuredClone(c)
  b.id = uid()
  if (isScene(c)) return reorderScene(p, b, scenes(p).indexOf(c) + 1)
  if (canOverlay(c)) {
    b.x = clamp(b.x + 52, 0, 1280)
    b.y = clamp(b.y + 35, 0, 720)
    return place(p, b, c.start, addRow(p, 'layer', c.row).id)
  }
  return place(p, b, end(c))
}
export function trim(p, c, edge, t) {
  const list = inRow(p, c.row),
    i = list.indexOf(c),
    next = { ...c }
  if (edge === 'left') {
    const earliest = hasTime(c) ? c.start - c.cut : 0
    const lo = Math.max(i ? end(list[i - 1]) : 0, earliest)
    const delta = sec(clamp(t, lo, c.start + playLength(c) - MIN) - c.start)
    next.start = sec(c.start + delta)
    next.cut = sec(Math.max(0, c.cut + delta))
    next.len = sec(c.len - delta)
    if (c.playFor != null) next.playFor = sec(c.playFor - delta)
  } else {
    const cap = isScene(c) ? end(c) + LIMIT - sceneEnd(p) : (list[i + 1]?.start ?? LIMIT)
    const max = hasTime(c) ? Math.min(cap, c.start + c.source - c.cut) : cap
    next.len = sec(clamp(t, c.start + MIN, max) - c.start)
    delete next.playFor
  }
  if (!hasTime(c) && next.cut + next.len > next.span) next.span = sec(next.cut + next.len)
  if (isScene(c)) {
    list[i] = next
    return arrangeScenes(p, list)[i]
  }
  if (next.playFor == null) delete c.playFor
  Object.assign(c, next)
  return c
}
export function snap(p, c, t, tolerance, playhead, both = true) {
  const anchors = [0, playhead, ...p.clips.flatMap((b) => (b.id === c?.id ? [] : [b.start, end(b)]))]
  let value = t,
    best = tolerance
  for (const a of anchors)
    for (const edge of both && c ? [0, c.len] : [0]) {
      const d = Math.abs(t + edge - a)
      if (d < best) {
        best = d
        value = a - edge
      }
    }
  return sec(value)
}
export function timeLabel(n, decimals = 1) {
  const v = Math.round(Math.max(0, n) * 10 ** decimals) / 10 ** decimals
  return (
    String(Math.floor(v / 60)).padStart(2, '0') +
    ':' +
    (v % 60).toFixed(decimals).padStart(decimals ? 3 + decimals : 2, '0')
  )
}
export function pose(c, t) {
  const s = frameTime(c, t),
    f = clamp(s / c.span, 0, 1),
    a = 2 * Math.PI * f
  let { x, y, z, rot, alpha } = c
  const jump = Math.sin(f * Math.PI)
  switch (c.motion) {
    case 'leap':
      x += (f - 0.5) * 755
      y += 68 - 218 * jump
      rot -= Math.cos(Math.PI * f) * 12
      break
    case 'float':
      y += 46 * Math.sin(a * 1.5)
      x -= 75 * Math.cos(a * 0.5)
      rot += Math.cos(a * 1.5) * 7
      break
    case 'spin':
      rot += f * 360
      break
    case 'shake':
      rot += Math.sin(3 * a) * 14
      break
    case 'wave':
      rot += Math.sin(2 * a) * 9
      y -= Math.abs(Math.sin(a)) * 32
      break
    case 'roll':
      x -= (x + 350) * Math.pow(1 - clamp(s / 0.65, 0, 1), 3)
      break
    case 'pop': {
      const k = Math.min(1, s / 0.32)
      z *= 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2
      alpha *= Math.min(1, s / 0.08)
      break
    }
    case 'puppet':
    case 'path': {
      const j = f * (c.path.length - 1),
        u = Math.floor(j),
        v = j - u
      const l = c.path[u],
        r = c.path[Math.min(u + 1, c.path.length - 1)]
      x += l[0] * (1 - v) + r[0] * v
      y += l[1] * (1 - v) + r[1] * v
      if (c.motion === 'puppet') {
        rot += l[2] * (1 - v) + r[2] * v
        z *= l[3] * (1 - v) + r[3] * v
      }
    }
  }
  return { x, y, z, rot, alpha, flip: c.flip, phase: c.motion === 'still' ? 0 : s * 6 }
}
