// Starter films are regular editable projects. Even the star is a stack of
// strokes made with the same pens, colours and shapes as a child's drawing.
import { addRow, clip, audioClip, demoMovie, empty, place, BLOCK } from './model.js'
import { asBlocks, fillScore } from './blocks.js'

function cue(p, library, id, start, duration, gain) {
  const take = library.find((t) => t.id === id)
  if (!take) return
  const sound = audioClip(take, start, duration)
  if (gain != null) sound.volume = gain
  place(p, sound, start)
}

function littleStar() {
  const mark = (tool, color, size, x1, y1, x2, y2) => ({
    tool,
    color,
    size,
    fill: true,
    points: [
      [x1, y1],
      [x2, y2],
    ],
  })
  const dark = '#1d253b',
    cream = '#fff9eb',
    pink = '#ff6158'
  const star = (ink, size) => mark('star', ink, size, 230, 94, 730, 606)
  const eye = (x) => mark('oval', dark, 6, x - 11, 305, x + 11, 343)
  const cheek = (x) => mark('oval', pink, 4, x - 19, 351, x + 19, 365)
  return [
    star(cream, 58),
    star(dark, 35),
    star('#ffd359', 13),
    eye(417),
    eye(543),
    cheek(395),
    cheek(565),
    mark('oval', cream, 2, 412, 310, 420, 318),
    mark('oval', cream, 2, 538, 310, 546, 318),
    {
      tool: 'pen',
      color: dark,
      size: 11,
      fill: false,
      points: [
        [451, 351],
        [460, 366],
        [480, 372],
        [500, 366],
        [509, 351],
      ],
    },
    {
      tool: 'pen',
      color: cream,
      size: 11,
      fill: false,
      points: [
        [468, 176],
        [456, 199],
        [445, 222],
      ],
    },
  ]
}
function starlight(library) {
  const p = empty('星星的晚安信')
  const path = Array.from({ length: 97 }, (_, i) => {
    const t = i / 96,
      f = t * t * (3 - 2 * t)
    const x = 179 + 861 * Math.pow(f, 1.8) + 83 * Math.sin(3.5 * Math.PI * f)
    const y = 372 - 215 * f - 111 * Math.sin(f * 3 * Math.PI)
    return [Math.round(x - 640), Math.round(y - 360)]
  })
  p.clips.push(
    clip('set', '星空之旅', 'scene', 0, 8, { art: 'sky' }),
    clip('drawing', '小星星', 'prop', 0, 8, { drawing: littleStar(), motion: 'path', path, z: 0.54 }),
    clip('text', '一句對白', 'text', 0.25, 3.33, {
      text: '紙飛機，請你幫我送一封信。',
      y: 612,
      style: 'sub',
      color: '#fff9eb',
      motion: 'pop',
    }),
    clip('text', '一句對白', 'text', 3.92, 3.84, {
      text: '告訴月亮，晚安！',
      y: 612,
      style: 'sub',
      color: '#fff9eb',
      motion: 'pop',
    }),
  )
  cue(p, library, 'M03b', 0, 8, 0.33)
  cue(p, library, 'F06a', 0.65, 2.4, 0.48)
  cue(p, library, 'F49b', 5.92, 1, 0.46)
  return p
}
function growl(library) {
  const p = empty('誰在咕嚕叫？')
  const buddy = addRow(p, 'layer', 'scene', '朋友')
  const snack = addRow(p, 'layer', 'prop', '小食')
  p.clips.push(
    clip('set', '迎風山徑', 'scene', 0, 4.5, { art: 'hill' }),
    clip('set', '街市早晨', 'scene', 4.5, 5, { art: 'market', transition: 'wipe' }),
    clip('sticker', '小恐龍', 'prop', 0, 4.5, { art: 28, x: 334, y: 438, z: 1.27, motion: 'shake' }),
    clip('sticker', '小恐龍', 'prop', 4.5, 5, { art: 28, x: 312, y: 438, z: 1.27, motion: 'wave' }),
    clip('actor', '小機械人', buddy.id, 0, 4.5, { art: 'robot', x: 938, y: 431, z: 0.93, motion: 'wave' }),
    clip('actor', '小機械人', buddy.id, 4.5, 5, { art: 'robot', x: 974, y: 431, z: 0.93, motion: 'shake' }),
    clip('sticker', '雞蛋仔', snack.id, 7.23, 2.27, { art: 2, x: 635, y: 404, z: 0.93, motion: 'pop' }),
  )
  for (const [text, start, len, x] of [
    ['咕嚕嚕……', 0.15, 1.85, 388],
    ['你在說恐龍話嗎？', 2.1, 2.3, 914],
    ['是我的肚子在叫！', 4.94, 2.04, 370],
    ['吃雞蛋仔吧！', 7.1, 2.32, 924],
  ])
    p.clips.push(
      clip('text', '對話框', 'text', start, len, {
        text,
        style: 'talk',
        color: '#1d253b',
        x,
        y: 155,
        motion: 'pop',
      }),
    )
  cue(p, library, 'M02a', 0, 9.5, 0.24)
  cue(p, library, 'F43a', 0.23, 1.7, 0.56)
  cue(p, library, 'F23b', 2.15, 1.23, 0.45)
  cue(p, library, 'F45b', 5.61, 1.2, 0.44)
  cue(p, library, 'F09a', 7.26, 1, 0.61)
  return p
}

// Author the longer exchanges as four individual beats for new directors.
// No dialogue overlaps, and the two characters each keep their own layer.
function easyFriends(library) {
  const original = growl(library)
  const p = empty(original.name)
  p.rows = original.rows
  const lines = original.clips.filter((c) => c.kind === 'text')
  const sounds = original.clips.filter((c) => c.kind === 'fx').sort((a, b) => a.start - b.start)
  for (let i = 0; i < 4; i++) {
    const start = i * BLOCK
    const scene = original.clips.filter((c) => c.start === (i < 2 ? 0 : 4.5) && c.kind !== 'music')
    for (const c of scene) {
      if (!['set', 'actor', 'sticker'].includes(c.kind)) continue
      p.clips.push(
        clip(c.kind, c.name, c.row, start, BLOCK, {
          art: c.art,
          x: c.x,
          y: c.y,
          z: c.z,
          transition: i === 2 ? c.transition : 'cut',
          motion: c.kind === 'set' || (i % 2 === 0) !== (c.kind === 'sticker') ? 'still' : c.motion,
        }),
      )
    }
    p.clips.push({ ...lines[i], start, len: BLOCK, span: BLOCK })
    if (sounds[i]) p.clips.push({ ...sounds[i], start })
  }
  const snack = original.clips.find((c) => c.art === 2)
  p.clips.push({ ...snack, start: 3 * BLOCK, len: BLOCK, span: BLOCK })
  const music = original.clips.find((c) => c.kind === 'music')
  if (music) fillScore(p, music)
  return asBlocks(p)
}

export function examples(library, easy = false) {
  if (easy) {
    const star = starlight(library)
    star.clips.filter((c) => c.kind === 'text')[1].start = BLOCK
    return [
      { key: 'fish', film: asBlocks(demoMovie(library)), at: 1.8, tip: '拖動場景，把整格搬到前面。' },
      { key: 'star', film: asBlocks(star), at: 3.45, tip: '替小星星畫上表情，再加一點魔法聲。' },
      { key: 'friends', film: easyFriends(library), at: 13.8, tip: '每格說一句話，幫小恐龍和機械人配音。' },
    ]
  }
  return [
    { key: 'fish', film: demoMovie(library), at: 1.8, tip: '拖動場景，試試改變故事次序。' },
    { key: 'star', film: starlight(library), at: 3.45, tip: '點選星星，畫新表情或重畫飛行路線。' },
    { key: 'friends', film: growl(library), at: 7.85, tip: '改寫對白，錄下兩位朋友的聲音。' },
  ]
}
