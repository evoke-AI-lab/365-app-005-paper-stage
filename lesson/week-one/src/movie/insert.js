import { $, tell, pngFile } from '../dom.js'
import { filePicker, takeVoice, pad } from '../local-studio.js'
import { frameAt } from '../../../first-five/src/timeline.js'
import { paperAssets } from '../../../first-five/src/stage.js'
import {
  clip,
  sec,
  place,
  scenes,
  isAudio,
  audioClip,
  lane,
  atTime,
  sceneEnd,
  length,
  addRow,
  empty,
  reorderScene,
  current,
  end,
  LIMIT,
  MIN,
  MAX_CLIPS,
  BLOCK,
} from './model.js'
import { asBlocks, blockStart, putBlock, inBlock } from './blocks.js'
import { blob64 } from './media.js'
import { maxBytes, unpack } from './project.js'
import { library } from './sounds.js'
import { sketch } from './drawing.js'
import { titles } from './renderer.js'

// Tap to change the backdrop. Dropping on the picture track inserts a whole
// scene, moving its neighbours and their attached captions with it.
function insert(s, a, where) {
  const p = s.p,
    t = sec(where?.t ?? (s.time >= length(p) && length(p) ? 0 : s.time))
  const bg = ['set', 'color'].includes(a.kind)
  const footage = ['video', 'image'].includes(a.kind)
  const row = lane(p, where?.row)
  const at = where?.t ?? current(p, s.time)
  const shot = scenes(p).find((c) => atTime(c, at))
  const attrs = { art: a.id ?? a.art }
  if (a.color) attrs.color = a.color
  if (a.kind === 'video') attrs.source = a.duration
  if (p.easy) {
    const start = blockStart(p, at)
    const background = bg || (footage && !where?.over && row?.kind !== 'layer')
    const append = where?.append || (footage && background && where?.t == null)
    // A + in an extra layer must add to that particular cell.
    const extra =
      row &&
      !['prop', 'text', 'scene', 'fx', 'music'].includes(row.id) &&
      !background &&
      row.kind === (isAudio(a) ? 'sound' : 'layer') &&
      !inBlock(p, row.id, start)
    if (a.kind === 'text') {
      const existing = !extra && inBlock(p, 'text', start)
      Object.assign(attrs, {
        style: a.style,
        text: existing?.kind === 'text' ? existing.text : a.text,
        y: { sub: 610, title: 350, talk: 188, note: 176 }[a.style],
      })
    }
    if (a.kind === 'drawing') attrs.drawing = a.drawing
    if (where?.over && !background) Object.assign(attrs, { x: where.x, y: where.y })
    else if (!background && a.kind !== 'text' && inBlock(p, 'prop', start)) {
      // Give a new friend space beside the character already in the shot.
      const count = p.clips.filter(
        (b) => b.start === start && lane(p, b.row).kind === 'layer' && b.kind !== 'text',
      ).length
      attrs.x = count % 2 ? 976 : 294
      attrs.y = count < 3 ? 374 : 210
    }
    const track = background ? 'scene' : a.kind === 'text' ? 'text' : 'prop'
    const c = isAudio(a) ? audioClip(a, start, BLOCK) : clip(a.kind, a.name, track, start, BLOCK, attrs)
    if (extra) c.row = row.id
    const added = putBlock(p, c, start, append)
    s.id = added.id
    s.time = added.start + BLOCK / 2
    return
  }
  if (bg || (footage && !where?.over && row?.kind !== 'layer')) {
    if (bg && shot && where?.t == null && !where?.append) {
      const c = clip(a.kind, a.name, 'scene', shot.start, shot.len, {
        ...attrs,
        id: shot.id,
        transition: shot.transition,
      })
      p.clips[p.clips.indexOf(shot)] = c
      lane(p, 'scene').off = false
      s.id = c.id
      s.time = sec(c.start + c.len / 2)
      return
    }
    const list = scenes(p)
    const index = where?.t == null ? list.length : list.filter((b) => b.start + b.len / 2 <= t).length
    const duration = Math.min(LIMIT - sceneEnd(p), a.duration || 4)
    if (duration < MIN) throw Error('影片最長三分鐘。請先縮短其他片段。')
    const c = reorderScene(p, clip(a.kind, a.name, 'scene', 0, duration, attrs), index)
    if (footage && a.duration > duration) tell('只加入了首 ' + duration + ' 秒。影片最長三分鐘。')
    lane(p, 'scene').off = false
    s.id = c.id
    s.time = sec(c.start + Math.min(c.len / 2, 1))
    return
  }
  const text = a.kind === 'text'
  const begin = a.kind === 'music' && !where ? 0 : t
  let duration = a.duration || 3
  if (!a.duration && shot && end(shot) - begin >= 0.4) duration = Math.min(4, end(shot) - begin)
  if (a.kind === 'music') {
    const pictureEnd = Math.max(0, ...p.clips.filter((b) => !isAudio(b)).map(end))
    if (pictureEnd - begin >= 0.2) duration = Math.min(duration, pictureEnd - begin)
    // A tap changes the score. A drop can mix two beds or place a later cue.
    if (!where) p.clips = p.clips.filter((b) => b.kind !== 'music' || b.row !== 'music' || b.start !== 0)
  }
  duration = sec(Math.min(duration, LIMIT - begin))
  if (duration < MIN) throw Error('請把播放線移到較早的位置。')
  if (text)
    Object.assign(attrs, {
      style: a.style,
      text: a.text,
      y: { sub: 610, title: 350, talk: 188, note: 176 }[a.style],
    })
  if (a.kind === 'drawing') attrs.drawing = a.drawing
  if (where?.over) Object.assign(attrs, { x: where.x, y: where.y })
  const c = isAudio(a)
    ? audioClip(a, begin, duration)
    : clip(a.kind, a.name, text ? 'text' : 'prop', begin, duration, attrs)
  place(p, c, begin, row?.id)
  s.id = c.id
  s.time = begin
}
async function fromStage(s, shots) {
  const p = empty('我的紙偶故事'),
    actors = new Map()
  const rows = ['prop']
  for (const shot of shots) {
    const start = sceneEnd(p),
      len = shot.duration
    if (start + len > LIMIT) throw Error('請先把故事縮短至三分鐘。')
    p.clips.push(clip('set', titles[shot.bg], 'scene', start, len, { art: shot.bg }))
    for (const [i, track] of shot.tracks.entries()) {
      if (!rows[i]) rows[i] = addRow(p, 'layer', rows[i - 1], '角色 ' + (i + 1)).id
      const standard = ['fish', 'robot'].includes(track.actor)
      if (!standard && !actors.has(track.actor)) {
        const sheet = pad(540, 440)
        const f = frameAt(track, 0)
        paperAssets().drawActor(
          sheet.getContext('2d'),
          track.actor,
          { ...f, x: 270, y: 220, z: 1, rot: 0, flip: 1 },
          false,
          1,
        )
        const a = await s.media.add(await pngFile(sheet), '我的紙偶')
        actors.set(track.actor, a.id)
        p.files.push(a.id)
      }
      const frames = Array.from({ length: 97 }, (_, j) => frameAt(track, (len * j) / 96))
      const path = frames.map((f) => [sec(f.x - 640), sec(f.y - 360), sec((f.rot * 180) / Math.PI), sec(f.z)])
      const props = {
        motion: 'puppet',
        path,
        art: standard ? track.actor : actors.get(track.actor),
        flip: frames[0].flip < 0,
      }
      const title = standard ? (track.actor === 'fish' ? '小金魚' : '小機械人') : '我的紙偶'
      p.clips.push(clip(standard ? 'actor' : 'image', title, rows[i], start, len, props))
    }
    if (shot.line)
      p.clips.push(
        clip('text', '對白', 'text', start, len, {
          text: shot.line.slice(0, 110),
          style: 'sub',
          color: '#fff9eb',
          y: 612,
        }),
      )
    if (shot.audio) {
      const a = await s.media.add(blob64(shot.audio, 'audio/wav'), '旁白')
      p.files.push(a.id)
      p.clips.push(audioClip({ ...a, kind: 'voice' }, start, Math.min(len, a.duration)))
    }
  }
  return p
}

export function insertions(s, api) {
  s.editText = () => {
    s.openPane('edit')
    const el = $('.mvMessage textarea', s.host)
    el?.focus({ preventScroll: true })
    el?.select()
  }
  s.add = (a, where) => {
    if (!s.commit(() => insert(s, a, where))) return
    s.timeline.reveal(s.id)
    s.openPane('')
    if (a.kind === 'text') s.editText()
    else if (s.p.easy && a.kind === 'music' && s.compact()) s.openPane('edit')
    else if (s.compact() && !s.p.easy) tell('已加入' + a.name + '。按「編輯」修改片段。')
  }
  s.draw = (c) => {
    s.stop()
    sketch(c?.drawing, (drawing) => {
      if (c)
        s.commit(() => {
          c.drawing = drawing
        })
      else s.add({ name: '我的圖畫', kind: 'drawing', drawing })
    })
  }
  async function load(task) {
    if (s.locked) return
    s.stop()
    s.lock(true)
    try {
      return await task()
    } catch (e) {
      tell(e.message || '讀取失敗。請試用其他檔案。')
    } finally {
      s.lock(false)
      s.collect()
      s.refresh()
    }
  }
  const open = (file) =>
    load(async () => {
      const p = await s.media.restore(await unpack(file, library))
      s.reset(p, true)
      tell('已開啟「' + p.name + '」。')
    })
  async function ingest(files, where, voice = false) {
    if (files.length === 1 && /\.dd365$/i.test(files[0].name)) return open(files[0])
    await load(async () => {
      if (!files.length) return
      const size =
        s.p.files.reduce((n, id) => n + s.media.metadata(id).blob.size, 0) +
        files.reduce((n, f) => n + f.size, 0)
      if (size > maxBytes || s.p.files.length + files.length > MAX_CLIPS)
        throw Error('素材合共最多 180 MB、240 個檔案。請分開製作。')
      const list = []
      const errors = []
      for (const file of files) {
        const name = voice ? '我的旁白' : file.name.replace(/\.[^.]*$/, '')
        try {
          const a = await s.media.add(file, name)
          if (voice) a.kind = 'voice'
          list.push(a)
        } catch (e) {
          errors.push(e.message)
        }
      }
      if (list.length) {
        const before = s.snapshot()
        for (const a of list) {
          s.p.files.push(a.id)
          const old = structuredClone(s.p)
          try {
            insert(s, a, where)
          } catch (e) {
            s.p = old
            errors.push(e.message)
          }
        }
        s.remember(before)
        s.openPane('')
      }
      if (errors.length) tell(errors[0])
      else if (s.p.easy && list.some((a) => a.duration > BLOCK))
        tell('已放入開頭 4 秒。想用全段，可在進階模式從「匯入」加入原檔。')
      else if (list.length) tell('已加入時間軸，也可以在「匯入」找到素材。')
    })
    s.timeline.reveal(s.id)
  }
  const pick = (accept = 'video/*,image/*,audio/*') => {
    s.stop()
    filePicker(accept, (files) => ingest(files), false, true)
  }
  const h = s.host
  const allow = (e) => e.dataTransfer?.types.includes('Files')
  function dropPosition(e, highlight = false) {
    // The first file becomes the backdrop. Once a scene exists, a file
    // dropped on the preview follows the same placement as a library item.
    const spot = sceneEnd(s.p) > 0 ? s.stage.dropPoint(e) : null
    return s.timeline.point(e, highlight) ?? spot ?? undefined
  }
  h.addEventListener('dragover', (e) => {
    if (!allow(e)) return
    e.preventDefault()
    if (s.locked) return
    const where = dropPosition(e, true)
    const files = Array.from(e.dataTransfer.items || []).filter((a) => a.kind === 'file')
    let message = '放手匯入素材'
    if (files.length && files.every((a) => /^(video|image)\//.test(a.type))) {
      if (where?.over || lane(s.p, where?.row)?.kind === 'layer') message = '放手加到圖層'
      else message = where ? (s.p.easy ? '放手更換這格的場景' : '放手插入場景') : '放手新增場景'
    } else if (files.length && files.every((a) => a.type.startsWith('audio/'))) message = '放手加入聲音'
    h.dataset.dropHelp = message
    h.classList.add('mvImporting')
    $('.mvPage', h).classList.toggle('mvTarget', !!where?.over)
  })
  function endDrop() {
    h.classList.remove('mvImporting')
    delete h.dataset.dropHelp
    $('.mvPage', h).classList.remove('mvTarget')
    s.timeline.clearDrop()
  }
  h.addEventListener('dragleave', (e) => {
    if (!h.contains(e.relatedTarget)) endDrop()
  })
  h.addEventListener('drop', (e) => {
    if (!allow(e)) return
    e.preventDefault()
    endDrop()
    if (s.locked) return
    ingest([...e.dataTransfer.files], dropPosition(e))
  })
  return {
    draw: () => s.draw(),
    import: () => pick(),
    importAudio: () => pick('audio/*'),
    open: () => filePicker('.dd365', open),
    story: () =>
      load(async () => {
        const p = await fromStage(s, api.viewShots())
        s.reset(s.p.easy ? asBlocks(p) : p)
        tell('故事已放入時間軸。鏡頭及關節細節保留在原本的片場。')
      }),
    record: () => {
      s.stop()
      takeVoice(
        '錄旁白',
        s.p.easy ? '用 4 秒為這一格說一句話。' : '看着畫面，為角色說一句話。',
        s.p.easy ? BLOCK : 20,
        (data) => ingest([blob64(data, 'audio/wav')], undefined, true),
      )
    },
    append: () => {
      const list = scenes(s.p)
      const art = ['tram', 'market', 'sea', 'city', 'hill', 'reading', 'sky'][list.length % 7]
      s.add({ kind: 'set', name: titles[art], art }, { append: true })
    },
  }
}
