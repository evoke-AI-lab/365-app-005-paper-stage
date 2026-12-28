// Easy films use the same edit list, renderer, mixer and project format as the
// precise editor. Every item occupies one block. A column is a complete shot.
import {
  BLOCK,
  LIMIT,
  MAX_CLIPS,
  atTime,
  clip,
  current,
  end,
  hasTime,
  isScene,
  lane,
  length,
  place,
  playLength,
  scenes,
  sec,
  uid,
} from './model.js'

export const blockStart = (p, t) => Math.floor(current(p, t) / BLOCK) * BLOCK
export const blockCount = (p) => length(p) / BLOCK
export const inBlock = (p, row, t) => p.clips.find((c) => c.row === row && c.start === t)
export const onGrid = (p) =>
  p.clips.every((c) => c.start % BLOCK === 0 && c.len === BLOCK) && scenes(p).length === blockCount(p)

function checkRoom(count, duration) {
  if (duration > LIMIT) throw Error('需要 ' + Math.ceil(duration / BLOCK) + ' 格，最多可以拍 ' + LIMIT / BLOCK + ' 格。請先縮短片段。')
  if (count > MAX_CLIPS) throw Error('片段已滿。請先移除一段。')
}
function plain(start) {
  return clip('color', '天空藍', 'scene', start, BLOCK, { color: '#bfe6ff' })
}

// Split a long recording into consecutive takes without changing its pitch or
// speed. Still art and motion share their original local clock across cuts.
function parts(c, start, count) {
  const timed = hasTime(c)
  const out = []
  for (let i = 0; i < count; i++) {
    const b = { ...c, start: start + i * BLOCK, len: BLOCK, id: i ? uid() : c.id }
    delete b.playFor
    if (timed) {
      b.cut = sec(c.cut + i * BLOCK)
      const available = sec(Math.min(playLength(c) - i * BLOCK, c.source - b.cut))
      if (available <= 0) break
      if (available < BLOCK) b.playFor = available
      b.span = Math.max(c.span, BLOCK)
    } else {
      b.span = sec(c.span * ((count * BLOCK) / c.len))
      b.cut = sec(c.cut * ((count * BLOCK) / c.len) + i * BLOCK)
      if (b.span > 3600 || b.cut > 3600) throw Error('這段動作需要用進階模式編輯。')
    }
    out.push(b)
  }
  return out
}

export function asBlocks(source) {
  const p = structuredClone(source)
  p.easy = true
  if (onGrid(p)) return p
  const list = scenes(p)
  const overlays = p.clips.filter((c) => !isScene(c))
  const slots = new Map()
  p.clips = []
  let t = 0
  for (const c of list) {
    slots.set(c, t)
    const pieces = parts(c, t, Math.ceil(c.len / BLOCK))
    p.clips.push(...pieces)
    t += pieces.length * BLOCK
  }
  checkRoom(p.clips.length, t)
  const originalEnd = list.length ? end(list.at(-1)) : 0
  for (const c of overlays) {
    const shot = list.find((b) => atTime(b, c.start))
    const offset = shot ? c.start - shot.start : c.start - originalEnd
    const start = (shot ? slots.get(shot) : t) + BLOCK * Math.floor(offset / BLOCK)
    for (const b of parts(c, start, Math.ceil(c.len / BLOCK))) {
      checkRoom(p.clips.length + 1, end(b))
      const off = lane(p, b.row).off
      place(p, b, b.start)
      if (off) lane(p, b.row).off = true
    }
  }
  const duration = length(p)
  for (; t < duration; t += BLOCK) p.clips.push(plain(t))
  checkRoom(p.clips.length, duration)
  return p
}

// Easy shelf actions target the selected column. One tap swaps the backing
// track, effect or caption. Extra characters and voiceovers keep their layers.
export function putBlock(p, c, start, append = false) {
  if (append) start = length(p)
  if (!p.clips.length && !isScene(c)) p.clips.push(plain(0))
  const next = parts(c, start, 1)[0]
  if (!next) throw Error('這一段沒有可播放的內容。')
  const old = inBlock(p, next.row, start)
  if (old && (isScene(next) || (['music', 'fx', 'text'].includes(next.kind) && old.kind === next.kind))) {
    if (isScene(next)) next.transition = old.transition
    p.clips.splice(p.clips.indexOf(old), 1)
  }
  checkRoom(p.clips.length + 1, end(next))
  if (isScene(next)) {
    p.clips.push(next)
    lane(p, 'scene').off = false
  } else {
    if (next.kind === 'music') {
      const previous = inBlock(p, next.row, start - BLOCK)
      if (previous?.art === next.art && previous.cut + 2 * BLOCK <= next.source + 0.05) {
        next.cut = previous.cut + BLOCK
        if (next.cut + BLOCK > next.source) next.playFor = sec(next.source - next.cut)
      }
    }
    place(p, next, start)
  }
  return next
}

export function duplicateBlock(p, source) {
  const group = p.clips.filter((c) => c.start === source.start)
  checkRoom(p.clips.length + group.length, length(p) + BLOCK)
  for (const c of p.clips) if (c.start > source.start) c.start += BLOCK
  const copies = structuredClone(group)
  for (const c of copies) {
    c.id = uid()
    c.start += BLOCK
  }
  p.clips.push(...copies)
  return copies[group.indexOf(source)]
}

export function deleteBlock(p, start) {
  p.clips = p.clips.filter((c) => c.start !== start)
  for (const c of p.clips) if (c.start > start) c.start -= BLOCK
}

// A scene carries every item in its column. A single item trades places with
// its neighbour on the same row. Neither operation can overwrite another take.
export function moveBlock(p, c, target) {
  const start = c.start
  const to = blockStart(p, target)
  if (start === to) return c
  if (isScene(c)) {
    const shift = start < to ? -BLOCK : BLOCK
    for (const b of p.clips) {
      if (b.start === start) b.start = to
      else if (b.start >= Math.min(start, to) && b.start <= Math.max(start, to)) b.start += shift
    }
  } else {
    const other = inBlock(p, c.row, to)
    if (other) other.start = start
    c.start = to
  }
  return c
}

export function fillScore(p, cue) {
  const count = blockCount(p)
  const keep = p.clips.filter((c) => c.row !== cue.row || c.kind !== 'music')
  if (keep.some((c) => c.row === cue.row)) throw Error('這一行還有別的聲音。請先在進階模式移開。')
  checkRoom(keep.length + count, length(p))
  const score = []
  for (let i = 0; i < count; i++) {
    const start = i * BLOCK
    const cut = (i % Math.max(1, Math.floor((cue.source + 0.05) / BLOCK))) * BLOCK
    const b = { ...cue, id: start === cue.start ? cue.id : uid(), start, cut, len: BLOCK }
    delete b.playFor
    if (b.source - cut < BLOCK) b.playFor = sec(b.source - cut)
    score.push(b)
  }
  lane(p, cue.row).off = false
  p.clips = [...keep, ...score]
}

// Join adjoining pieces of one take before mixing. That avoids a fade or a
// gap at every four-second boundary, even when playing from the middle.
export function continuousTakes(clips) {
  const result = []
  const last = new Map()
  for (const c of clips.slice().sort((a, b) => a.start - b.start)) {
    const prev = last.get(c.row)
    if (
      prev &&
      prev.art === c.art &&
      prev.kind === c.kind &&
      end(prev) === c.start &&
      prev.playFor == null &&
      sec(prev.cut + prev.len) === c.cut &&
      prev.fade === c.fade &&
      prev.volume === c.volume
    ) {
      if (c.playFor != null) prev.playFor = sec(prev.len + c.playFor)
      prev.len = sec(prev.len + c.len)
    } else {
      const copy = { ...c }
      result.push(copy)
      last.set(c.row, copy)
    }
  }
  return result
}
