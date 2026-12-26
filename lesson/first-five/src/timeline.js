// A take has a fixed duration. Dialogue, audio and motion are independent.
export const makePose = (x = 590, y = 250, z = 1, parts = 3) => ({
  x,
  y,
  z,
  rot: 0,
  flip: 1,
  angles: Array(parts).fill(0),
})
export const startTake = (actor, pose) => ({ actor, frames: [{ ...structuredClone(pose), at: 0 }] })
export function frameAt(track, t) {
  const rows = track.frames
  let a = rows[0]
  if (t <= a.at) return structuredClone(a)
  for (let i = 1; i < rows.length; i++) {
    const b = rows[i]
    if (t <= b.at) {
      const p = (t - a.at) / (b.at - a.at)
      const mix = (x, y) => x + (y - x) * p
      return {
        at: t,
        x: mix(a.x, b.x),
        y: mix(a.y, b.y),
        rot: mix(a.rot, b.rot),
        z: mix(a.z, b.z),
        flip: p < 0.5 ? a.flip : b.flip,
        angles: a.angles.map((x, j) => mix(x, b.angles[j])),
      }
    }
    a = b
  }
  return structuredClone(a)
}
export const lengthOf = (shots) => shots.reduce((s, x) => s + x.duration, 0)
export function locate(shots, position) {
  for (const [i, s] of shots.entries()) {
    if (position < s.duration || i === shots.length - 1)
      return { i, t: Math.min(s.duration, Math.max(0, position)) }
    position -= s.duration
  }
}
export function resize(shot, duration) {
  for (const t of shot.tracks) for (const f of t.frames) f.at *= duration / shot.duration
  shot.duration = duration
}
export function pickup(shot, t) {
  return shot.tracks.map((track) => frameAt(track, t))
}
export function continuation(shot) {
  const s = structuredClone(shot)
  s.audio = ''
  s.line = ''
  s.tracks = s.tracks.map((track) => startTake(track.actor, frameAt(track, s.duration)))
  for (const t of s.tracks) t.frames[0].at = 0
  return s
}
export function movePose(track, t, pose) {
  const frame = { ...structuredClone(pose), at: t }
  const rows = track.frames.filter((q) => (q.at === 0 && t !== 0) || Math.abs(q.at - t) > 0.025)
  track.frames = [...rows, frame].sort((a, b) => a.at - b.at)
}
export function demo() {
  const plan = [
    [
      'tram',
      '我想趕上尾班車，卻一跳就越過了車頂！',
      [
        [282, 385, 0, 0.45, -0.55],
        [415, 228, -0.15, -0.65, 0.88],
        [640, 185, -0.03, -0.85, 0.85],
        [843, 209, 0.09, -0.26, 0.7],
        [1045, 394, 0, 0.36, -0.51],
      ],
    ],
    [
      'market',
      '天亮了，賣橙的姨姨叫我跟着海風走。',
      [
        [230, 370, 0.03, 0.3, -0.3],
        [481, 342, -0.08, -0.3, 0.37],
        [704, 393, 0.05, 0.42, -0.42],
        [914, 355, -0.18, 0, 0.2],
      ],
    ],
    [
      'sea',
      '終於回家了！這雙鞋該放在哪裏？',
      [
        [231, 397, 0, 0.3, -0.4],
        [476, 299, -0.2, -0.4, 0.6],
        [728, 245, 0.03, 0.4, -0.45],
        [979, 345, 0.15, 0, 0],
      ],
    ],
  ]
  return {
    actors: [],
    shots: plan.map(([bg, line, points]) => ({
      bg,
      line,
      audio: '',
      duration: 4,
      tracks: [
        {
          actor: 'fish',
          frames: points.map(([x, y, rot, l, r], i) => ({
            at: (4 * i) / (points.length - 1),
            x,
            y,
            rot,
            z: bg === 'tram' ? 1 : 1.1,
            flip: 1,
            angles: [-l, -r, i % 2 ? 0.22 : -0.22],
          })),
        },
      ],
    })),
  }
}
function header(s, n) {
  try {
    const payload = s.slice(s.indexOf(',') + 1)
    if (payload.length % 4) return null
    const bytes = Uint8Array.from(atob(payload.slice(0, Math.ceil(n / 3) * 4)), (v) => v.charCodeAt(0))
    if (bytes.length < n) return null
    return new DataView(bytes.buffer)
  } catch {
    return null
  }
}
function imageBounds(s) {
  const h = header(s, 24)
  if (!h || h.getUint32(0) !== 0x89504e47 || h.getUint32(4) !== 0x0d0a1a0a || h.getUint32(12) !== 0x49484452)
    return null
  const w = h.getUint32(16),
    height = h.getUint32(20)
  if (!w || w > 1100 || !height || height > 1100) return null
  return [w, height]
}
function validWav(s) {
  const h = header(s, 44)
  const body = s.slice(s.indexOf(',') + 1),
    len = (body.length * 3) / 4 - (body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0)
  return (
    h &&
    h.getUint32(0) === 0x52494646 &&
    h.getUint32(4, true) === len - 8 &&
    h.getUint32(8) === 0x57415645 &&
    h.getUint32(12) === 0x666d7420 &&
    h.getUint32(16, true) === 16 &&
    h.getUint16(20, true) === 1 &&
    h.getUint16(22, true) === 1 &&
    h.getUint32(24, true) === 24000 &&
    h.getUint16(34, true) === 16 &&
    h.getUint32(36) === 0x64617461 &&
    h.getUint32(40, true) === len - 44 &&
    len > 44 &&
    len % 2 === 0 &&
    len <= 12 * 48000 + 44
  )
}
export function changeActor(project, index, n, who, partCount, everywhere = false) {
  const current = project.shots[index].tracks[n]
  const id = current.actor
  const selected = everywhere
    ? project.shots.flatMap((s) => s.tracks.filter((v) => v.actor === id))
    : [current]
  for (const tr of selected) {
    if (tr.actor === who) continue
    tr.actor = who
    for (const f of tr.frames) f.angles = Array(partCount).fill(0)
  }
}
// Normalised keys are tied to the beginning, midpoint and end of a shot.
// Older workfiles contain no lens and still open as a wide shot.
export function validLens(lens) {
  if (lens === undefined) return true
  const within = (x, a, b) => Number.isFinite(x) && x >= a && x <= b
  return !!lens && (lens.fit === undefined || typeof lens.fit === 'boolean') && ['wide', 'track', 'push', 'free'].includes(lens.mode) &&
    Number.isInteger(lens.who) && within(lens.who, 0, 3) && within(lens.power, 1, 2.5) &&
    Array.isArray(lens.keys) && lens.keys.length === 3 &&
    lens.keys.every(p => Array.isArray(p) && p.length === 3 &&
    within(p[0], 0, 1280) && within(p[1], 0, 720) && within(p[2], 1, 2.5))
}
export function validFilm(f) {
  const small = (s, n) => typeof s === 'string' && s.length <= n,
    okNum = (n, a, b) => Number.isFinite(n) && n >= a && n <= b

  if (
    !f ||
    !Array.isArray(f.actors) ||
    f.actors.length > 12 ||
    !Array.isArray(f.shots) ||
    !f.shots.length ||
    f.shots.length > 16
  )
    return false
  const known = new Map([
    ['fish', 3],
    ['robot', 2],
  ])
  for (const a of f.actors) {
    if (
      !a ||
      !small(a.id, 32) ||
      !/^p[0-9a-z]+$/.test(a.id) ||
      known.has(a.id) ||
      !small(a.img, 6400000) ||
      !/^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(a.img)
    )
      return false
    const bounds = imageBounds(a.img)
    if (!bounds) return false
    const point = (v) => Array.isArray(v) && v.length === 2 && v.every((x, i) => okNum(x, 0, bounds[i]))
    if (
      !Array.isArray(a.parts) ||
      a.parts.length > 5 ||
      !a.parts.every(
        (p) =>
          point(p?.pin) &&
          point(p.handle) &&
          Array.isArray(p.path) &&
          p.path.length >= 3 &&
          p.path.length <= 512 &&
          p.path.every(point),
      )
    )
      return false
    known.set(a.id, a.parts.length)
  }
  return f.shots.every(
    (s) =>
      s &&
      ['tram', 'market', 'sea'].includes(s.bg) &&
      validLens(s.lens) &&
      okNum(s.duration, 2, 12) &&
      small(s.line, 80) &&
      small(s.audio, 770000) &&
      (!s.audio || (/^data:audio\/wav;base64,[A-Za-z0-9+/]+=*$/.test(s.audio) && validWav(s.audio))) &&
      Array.isArray(s.tracks) &&
      s.tracks.length > 0 &&
      s.tracks.length <= 4 &&
      s.tracks.every(
        (k) =>
          known.has(k?.actor) &&
          Array.isArray(k.frames) &&
          k.frames.length > 0 &&
          k.frames.length <= 1500 &&
          k.frames.every(
            (r, i) =>
              r &&
              okNum(r.at, 0, s.duration + 1e-6) &&
              (i > 0 ? r.at > k.frames[i - 1].at : r.at === 0) &&
              okNum(r.x, 0, 1280) &&
              okNum(r.y, 0, 720) &&
              okNum(r.z, 0.25, 2.2) &&
              okNum(r.rot, -7, 7) &&
              [1, -1].includes(r.flip) &&
              Array.isArray(r.angles) &&
              r.angles.length === known.get(k.actor) &&
              r.angles.every((x) => okNum(x, -7, 7)),
          ),
      ),
  )
}
