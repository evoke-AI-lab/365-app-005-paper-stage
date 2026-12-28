import { audioContext } from '../../../first-five/src/sound.js'
import { pad, photoOf } from '../local-studio.js'
import {
  MIN,
  LIMIT,
  sec,
  clamp,
  uid,
  hasMedia,
  videoTime,
  lane,
  isAudio,
  active,
  current,
  length,
  playLength,
} from './model.js'
import { continuousTakes } from './blocks.js'
import { types, maxBytes } from './project.js'
import { library } from './sounds.js'

export function blob64(data, type) {
  const bytes = Uint8Array.from(atob(data.split(',').at(-1)), (b) => b.charCodeAt(0))
  return new Blob([bytes], { type })
}
export function waitFor(el, name, timeout = 12000) {
  return new Promise((resolve, reject) => {
    function done(e) {
      clearTimeout(timer)
      el.removeEventListener('error', done)
      el.removeEventListener(name, done)
      if (e?.type === name) resolve()
      else reject(Error('無法讀取這段媒體，請試用另一個檔案。'))
    }
    const timer = setTimeout(done, timeout)
    el.addEventListener(name, done)
    el.addEventListener('error', done)
  })
}
function videoPlayer(url) {
  const v = document.createElement('video')
  v.playsInline = true
  v.preload = 'auto'
  v.muted = true
  v.src = url
  return v
}
export function freeVideo(v) {
  v.pause()
  v.removeAttribute('src')
  v.load()
}
async function seekVideo(v, at) {
  if (Math.abs(v.currentTime - at) > 0.0005) {
    const pending = waitFor(v, 'seeked')
    v.currentTime = at
    await pending
  } else if (v.seeking) await waitFor(v, 'seeked')
  if (v.readyState < 2) await waitFor(v, 'loadeddata')
}
async function firstFrame(v) {
  const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight))
  const frame = pad(
    Math.max(1, Math.round(v.videoWidth * scale)),
    Math.max(1, Math.round(v.videoHeight * scale)),
  )
  const g = frame.getContext('2d')
  g.drawImage(v, 0, 0, frame.width, frame.height)
  // WebKit can fire loadeddata before its first paint, leaving a transparent
  // canvas even for opaque H.264. Seek forward and back to prime that decoder.
  if (!g.getImageData(Math.floor(frame.width / 2), Math.floor(frame.height / 2), 1, 1).data[3]) {
    await seekVideo(v, Math.min(0.075, v.duration / 2))
    await seekVideo(v, 0.002)
    g.clearRect(0, 0, frame.width, frame.height)
    g.drawImage(v, 0, 0, frame.width, frame.height)
  }
  return frame
}
export function peaks(buffer, size = 180) {
  const x = buffer.getChannelData(0),
    step = x.length / size
  let max = 0.001
  const result = Array.from({ length: size }, (_, i) => {
    let value = 0
    for (let j = Math.floor(step * i); j < Math.floor(step * (i + 1)); j += Math.max(1, Math.floor(step / 160)))
      value = Math.max(value, Math.abs(x[j]))
    max = Math.max(max, value)
    return value
  })
  return result.map((v) => Math.round((100 * v) / max))
}
export function waveform(c, data, start = 0, len = 1) {
  const g = c.getContext('2d'),
    h = c.height / 2
  g.clearRect(0, 0, c.width, c.height)
  g.fillStyle = '#ffffff'
  for (let i = 0; i < c.width; i += 5) {
    const sample = data[Math.floor(data.length * (start + (len * i) / c.width))]
    const r = Math.max(1, Math.sqrt((sample || 0) / 100) * h)
    g.fillRect(i, h - r, 3, r * 2)
  }
}
export function mediaStore(repaint) {
  const pool = new Map(),
    players = new Map()
  const index = new Map(library.map((a) => [a.id, a]))
  const decoded = new Map()
  function metadata(id) {
    return pool.get(id) || index.get(id)
  }
  async function add(blob, name, id = uid()) {
    if (!blob.size || blob.size > maxBytes || !types.test(blob.type))
      throw Error('請選擇相片、MP4、WebM 或錄音檔，檔案上限為 180 MB。')
    const kind = blob.type.split('/')[0]
    const a = { id, name: name.slice(0, 100) || '素材', kind, blob, url: URL.createObjectURL(blob) }
    let v
    try {
      if (kind === 'image') {
        const im = await photoOf(a.url).catch((error) => {
          throw Error(error.message === 'size' ? '相片太大，請先縮小圖片。' : '無法讀取圖片，請檢查檔案或改用 PNG 或 JPEG。')
        })
        const scale = Math.min(1, 2560 / Math.max(im.naturalWidth, im.naturalHeight))
        a.poster = pad(
          Math.max(1, Math.round(im.naturalWidth * scale)),
          Math.max(1, Math.round(im.naturalHeight * scale)),
        )
        a.poster.getContext('2d').drawImage(im, 0, 0, a.poster.width, a.poster.height)
      } else {
        if (kind === 'video') {
          v = videoPlayer(a.url)
          if (v.readyState < 2) await waitFor(v, 'loadeddata')
          if (!v.videoWidth || !Number.isFinite(v.duration)) throw Error('請選擇有畫面及固定長度的短片。')
          a.duration = sec(v.duration)
          if (a.duration < MIN || a.duration > LIMIT + 0.001) throw Error('請選用 0.1 秒至三分鐘的短片。')
          a.poster = await firstFrame(v)
        }
        try {
          a.buffer = await audioContext().decodeAudioData(await blob.arrayBuffer())
          if (kind === 'audio') a.duration = sec(a.buffer.duration)
          a.peaks = peaks(a.buffer)
        } catch {
          if (kind === 'audio') throw Error('這個瀏覽器無法讀取錄音。請試用 MP3 或 WAV。')
          a.silent = true
        }
        if (a.duration < MIN || a.duration > LIMIT + 0.001) throw Error('請選擇長度介乎 0.1 秒至三分鐘的片段。')
      }
      pool.set(id, a)
      return a
    } catch (e) {
      URL.revokeObjectURL(a.url)
      throw e
    } finally {
      if (v) freeVideo(v)
    }
  }
  async function bufferFor(id) {
    if (pool.has(id)) return pool.get(id).buffer
    if (!index.has(id)) return
    if (!decoded.has(id)) {
      const context = audioContext()
      const result = fetch(index.get(id).src, { credentials: 'same-origin' })
        .then(response => {
          if (!response.ok) throw Error('未能載入聲音，請再試一次。')
          return response.arrayBuffer()
        })
        .then(bytes => context.decodeAudioData(bytes))
      decoded.set(id, result)
      if (decoded.size > 10) decoded.delete(decoded.keys().next().value)
      result.catch(() => { if (decoded.get(id) === result) decoded.delete(id) })
    }
    return decoded.get(id)
  }
  function getVideo(c) {
    let v = players.get(c.id)
    const url = pool.get(c.art)?.url
    if (!url) return
    if (!v || v.src !== url) {
      if (v) freeVideo(v)
      v = videoPlayer(url)
      players.set(c.id, v)
      v.addEventListener('seeked', repaint)
      v.addEventListener('loadeddata', repaint)
    }
    return v
  }
  function stopVideos() {
    for (const v of players.values()) if (!v.paused) v.pause()
  }
  function sync(p, t, play = false) {
    const on = new Set()
    for (const c of active(p, current(p, t))) {
      if (c.kind !== 'video') continue
      const v = getVideo(c)
      if (!v) continue
      on.add(c.id)
      const at = videoTime(c, t)
      const hold = c.playFor != null && t - c.start >= c.playFor
      if ((!play || hold) && !v.paused) v.pause()
      if (v.readyState >= 1 && Math.abs(v.currentTime - at) > (play ? 0.18 : 0.008)) v.currentTime = at
      if (play && !hold && v.paused && !v.ended) v.play().catch(() => {})
    }
    for (const [id, v] of players) if (!on.has(id) && !v.paused) v.pause()
  }
  async function seek(p, t) {
    await Promise.all(
      active(p, current(p, t))
        .filter((c) => c.kind === 'video')
        .map(async (c) => {
          const v = getVideo(c)
          if (v.readyState < 1) await waitFor(v, 'loadedmetadata')
          await seekVideo(v, videoTime(c, t, v.duration))
        }),
    )
  }
  function imageFor(c) {
    const a = metadata(c.art)
    const v = players.get(c.id)
    // The decoded first frame remains available while the video element
    // rewinds. Some implementations report seeked before it can be painted.
    if (c.kind === 'video' && v && v.readyState >= 2 && v.currentTime > 0.0005) return v
    return a?.poster
  }
  function discard(a) {
    if (a) URL.revokeObjectURL(a.url)
    pool.delete(a?.id)
  }
  function clean(projects) {
    const ids = new Set(projects.flatMap((p) => p.files))
    for (const [id, a] of pool) if (!ids.has(id)) discard(a)
    const used = new Set(projects[0].clips.filter((c) => c.kind === 'video').map((c) => c.id))
    for (const [id, v] of players)
      if (!used.has(id)) {
        v.removeEventListener('loadeddata', repaint)
        v.removeEventListener('seeked', repaint)
        freeVideo(v)
        players.delete(id)
      }
  }
  async function restore(data) {
    // Remap imported IDs before touching the current project's undo history.
    const map = new Map()
    try {
      for (const f of data.media) {
        const a = await add(f.blob, f.name)
        map.set(f.id, a.id)
      }
      for (const c of data.film.clips)
        if (hasMedia(c)) {
          c.art = map.get(c.art)
          const f = pool.get(c.art)
          if (c.source > f.duration + 0.1) throw Error('工作檔的素材長度不符。')
        }
      data.film.files = Array.from(map.values())
      return data.film
    } catch (e) {
      for (const id of map.values()) discard(pool.get(id))
      throw e
    }
  }
  return { pool, metadata, add, restore, clean, discard, bufferFor, seek, sync, imageFor, stopVideos }
}

// The same source offset, fader and gain envelope are used by both the live and offline mixers.
export async function tracks(p, media, from = 0, to = length(p)) {
  const clips = continuousTakes(
    p.clips.filter(
      (c) =>
        (isAudio(c) || c.kind === 'video') &&
        !lane(p, c.row).off &&
        c.volume > 0 &&
        c.start < to &&
        c.start + playLength(c) > from,
    ),
  )
  return (await Promise.all(clips.map(async (c) => ({ c, buf: await media.bufferFor(c.art) })))).filter(
    (x) => x.buf,
  )
}
export function schedule(ctx, dest, tracks, base, from, to) {
  const nodes = []
  for (const { c, buf } of tracks) {
    const skip = Math.max(0, from - c.start),
      offset = c.cut + skip
    const take = playLength(c)
    const len = Math.min(take - skip, buf.duration - offset, to - Math.max(c.start, from))
    if (len <= 0.0001) continue
    const node = ctx.createBufferSource(),
      level = ctx.createGain()
    node.buffer = buf
    node.connect(level)
    level.connect(dest)
    const t = base + Math.max(0, c.start - from),
      fade = Math.min(take / 2, c.fade ?? 0.012)
    const peak = (x) => (fade ? c.volume * clamp(Math.min(x, take - x) / fade, 0, 1) : c.volume)
    const points = [skip, fade, take - fade, skip + len].filter((x) => x >= skip && x <= skip + len)
    level.gain.setValueAtTime(peak(skip), t)
    for (const x of points.slice(1)) level.gain.linearRampToValueAtTime(peak(x), t + x - skip)
    node.start(t, offset, len)
    nodes.push(node)
  }
  return () =>
    nodes.forEach((s) => {
      try {
        s.stop()
      } catch {}
    })
}
export async function mixdown(p, media) {
  const ctx = new OfflineAudioContext(2, Math.ceil(length(p) * 48000), 48000)
  schedule(ctx, ctx.destination, await tracks(p, media), 0, 0, length(p))
  const out = await ctx.startRendering()
  // Prevent clipping in a layered mix without boosting quiet voiceovers or pauses.
  let max = 1
  for (let i = 0; i < 2; i++) {
    const data = out.getChannelData(i)
    for (let j = 0; j < data.length; j++) max = Math.max(max, Math.abs(data[j]))
  }
  if (max > 1)
    for (let i = 0; i < 2; i++) {
      const data = out.getChannelData(i)
      for (let j = 0; j < data.length; j++) data[j] /= max
    }
  return out
}
export { audioContext, library }
