import {
  MIN,
  LIMIT,
  MAX_CLIPS,
  MAX_LAYERS,
  defaultRows,
  lane,
  inRow,
  hasMedia,
  hasTime,
  playLength,
  BLOCK,
  isAudio,
  isScene,
  motions,
  transitions,
  end,
} from './model.js'
import { onGrid } from './blocks.js'

// The project is a length-prefixed JSON edit list followed by the original binary
// media, in manifest order. No object URLs, network locations or executable markup.
const signature = 'DD365-MOVIE-1\n'
const encoder = new TextEncoder(),
  decoder = new TextDecoder('utf-8', { fatal: true })
const headerSize = encoder.encode(signature).length + 4
export const maxBytes = 180 * 1024 * 1024
const maxHeader = 10 * 1024 * 1024
export const types =
  /^(?:image\/(?:png|jpeg|webp|gif|avif)|audio\/(?:mpeg|mp3|mp4|x-m4a|aac|wav|x-wav|wave|webm|ogg|flac)|video\/(?:mp4|quicktime|webm|ogg))$/
const need = (test, message = '工作檔內容有誤，請選擇由剪接室儲存的檔案。') => {
  if (!test) throw Error(message)
}
const num = (n, min, max) => Number.isFinite(n) && n >= min && n <= max
const list = (arr, max) => Array.isArray(arr) && arr.length <= max
const text = (s, max) => typeof s === 'string' && s.length <= max
const key = (s) => text(s, 64) && /^[a-zA-Z0-9_-]+$/.test(s) && !Object.hasOwn(Object.prototype, s)
const swatch = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
const unique = (arr) => new Set(arr.map((a) => a.id)).size === arr.length
function checkPen(steps) {
  need(list(steps, 500))
  let total = 0
  for (const step of steps) {
    need(
      ['pen', 'rub', 'rect', 'oval', 'star', 'line', 'arrow', 'heart'].includes(step.tool) &&
        swatch(step.color) &&
        num(step.size, 1, 110),
    )
    need(list(step.points, 4096) && step.points.length > 0 && typeof step.fill === 'boolean')
    for (const xy of step.points) need(list(xy, 2) && xy.length === 2 && xy.every((v) => num(v, -60, 1300)))
    total += step.points.length
  }
  need(total < 100000)
}
export function validateMovie(p, files = [], library = []) {
  need(
    p &&
      text(p.name, 72) &&
      list(p.clips, MAX_CLIPS) &&
      list(p.rows, MAX_LAYERS) &&
      unique(p.clips) &&
      unique(p.rows),
  )
  need(list(files, MAX_CLIPS) && unique(files))
  need(p.easy === undefined || typeof p.easy === 'boolean')
  const assets = new Map()
  for (const f of files) {
    need(
      key(f.id) &&
        text(f.name, 160) &&
        types.test(f.type) &&
        Number.isInteger(f.bytes) &&
        f.bytes > 0 &&
        f.bytes <= maxBytes,
    )
    assets.set(f.id, f)
  }
  for (const r of defaultRows()) need(lane(p, r.id)?.kind === r.kind)
  const track = p.rows.findIndex((r) => r.kind === 'scene')
  p.rows.forEach((r, i) => {
    need(key(r.id) && text(r.name, 32) && (r.off === undefined || typeof r.off === 'boolean'))
    need(r.kind === (i < track ? 'layer' : i === track ? 'scene' : 'sound'))
  })
  for (const c of p.clips) {
    need(key(c.id) && key(c.row) && lane(p, c.row) && text(c.name, 160))
    need(
      [
        'set',
        'actor',
        'sticker',
        'drawing',
        'text',
        'image',
        'video',
        'voice',
        'audio',
        'music',
        'fx',
        'color',
      ].includes(c.kind),
    )
    need(
      num(c.start, 0, LIMIT) &&
        num(c.len, MIN, LIMIT) &&
        end(c) <= LIMIT &&
        num(c.span, MIN, 3600) &&
        num(c.cut, 0, 3600),
    )
    need(
      num(c.x, -3000, 4280) &&
        num(c.y, -2400, 3120) &&
        num(c.z, 0.05, 8) &&
        num(c.rot, -1080, 1080) &&
        typeof c.flip === 'boolean',
    )
    need(
      num(c.alpha, 0, 1) &&
        num(c.volume, 0, 2) &&
        Object.hasOwn(motions, c.motion) &&
        Object.hasOwn(transitions, c.transition),
    )
    need(c.fade === undefined || num(c.fade, 0, 10))
    need(c.fit === undefined || ['fit', 'fill'].includes(c.fit))
    if (isScene(c)) need(['set', 'video', 'image', 'color'].includes(c.kind))
    else need(lane(p, c.row).kind === (isAudio(c) ? 'sound' : 'layer'))
    if (c.playFor !== undefined) need(hasTime(c) && num(c.playFor, 0.001, c.len) && c.len - c.playFor <= BLOCK)
    if (hasTime(c)) need(num(c.source, MIN, 3600) && playLength(c) + c.cut <= c.source + 0.002)
    if (c.motion === 'path' || c.motion === 'puppet') {
      need(list(c.path, 500) && c.path.length >= 2)
      for (const pt of c.path) {
        need(list(pt, 4) && pt.length === (c.motion === 'path' ? 2 : 4) && pt.every((n) => num(n, -4400, 4400)))
        if (c.motion === 'puppet') need(num(pt[3], 0.01, 10))
      }
    }
    if (c.kind === 'set') need(['tram', 'market', 'sea', 'hill', 'city', 'reading', 'sky'].includes(c.art))
    if (c.kind === 'color') need(swatch(c.color))
    if (c.kind === 'actor') need(['fish', 'robot'].includes(c.art))
    if (c.kind === 'sticker') need(Number.isInteger(c.art) && num(c.art, 0, 79))
    if (c.kind === 'drawing') checkPen(c.drawing)
    if (c.kind === 'text')
      need(text(c.text, 140) && ['sub', 'title', 'talk', 'note'].includes(c.style) && swatch(c.color))
    if (hasMedia(c)) {
      const f = assets.get(c.art)
      need(f && f.type.split('/')[0] === (isAudio(c) ? 'audio' : c.kind))
    }
    if (c.kind === 'music' || c.kind === 'fx') {
      const a = library.find((a) => a.id === c.art && a.kind === c.kind)
      need(
        a && c.cut + playLength(c) <= a.duration + 0.05,
        '這份工作檔用到另一個版本的音樂庫。請以原來的剪接室開啟。',
      )
    }
  }
  for (const row of p.rows) {
    let t = 0
    for (const c of inRow(p, row.id)) {
      need(t <= c.start && (row.kind !== 'scene' || t === c.start))
      t = end(c)
    }
  }
  if (p.easy) need(onGrid(p), '簡易模式的片段必須每格 4 秒。')
  return p
}
export function pack(p, pool, library) {
  const keys = Array.from(new Set(p.clips.filter(hasMedia).map((c) => c.art)))
  const blobs = keys.map((id) => pool.get(id)?.blob)
  const files = keys.map((id, i) => ({
    id,
    name: pool.get(id)?.name,
    type: blobs[i]?.type,
    bytes: blobs[i]?.size,
  }))
  const film = { name: p.name, rows: p.rows, clips: p.clips, files: keys }
  if (p.easy) film.easy = true
  validateMovie(film, files, library)
  const data = encoder.encode(JSON.stringify({ film, files }))
  need(data.length <= maxHeader, '圖畫太複雜，請分開儲存。')
  need(blobs.reduce((sum, b) => sum + b.size, 0) <= maxBytes, '已使用的素材超過 180 MB，請先刪去部分片段。')
  const size = new Uint8Array(4)
  new DataView(size.buffer).setUint32(0, data.length)
  return new Blob([signature, size, data, ...blobs], { type: 'application/octet-stream' })
}
export async function unpack(file, library) {
  need(file.size <= maxHeader + maxBytes + headerSize, '工作檔太大。')
  const head = await file.slice(0, headerSize).arrayBuffer()
  need(
    head.byteLength === headerSize && decoder.decode(head.slice(0, -4)) === signature,
    '請選擇剪接室的工作檔。舊故事請在「三步拍戲」的「儲存故事」內打開。',
  )
  const bytes = new DataView(head).getUint32(headerSize - 4)
  need(bytes <= maxHeader && file.size >= bytes + headerSize)
  let i = headerSize + bytes
  const { film, files } = JSON.parse(decoder.decode(await file.slice(headerSize, i).arrayBuffer()))
  validateMovie(film, files, library)
  need(file.size - i <= maxBytes && files.reduce((t, f) => t + f.bytes, i) === file.size)
  const media = files.map(({ id, name, type, bytes }) => {
    const blob = file.slice(i, i + bytes, type)
    i += bytes
    return { id, name, blob }
  })
  film.files = media.map((f) => f.id)
  return { film, media }
}
