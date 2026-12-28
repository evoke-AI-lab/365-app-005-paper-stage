// icons: PencilLine Paintbrush Eraser CirclePlus
import { $, $$, on, panel, esc, tell, btn, icon, clamp } from './dom.js'
import { pad, brush, mapPoint } from './local-studio.js'
import { getActor } from '../../first-five/src/stage.js'
import { removeGround, dataRect } from '../../first-five/src/paper.js'
import { protectDrawing } from '../../first-five/src/puppet-draft.js'
export const nick = (id) => (id === 'fish' ? '金魚' : id === 'robot' ? '機械人' : '我的畫')
const paint = ['#14243a', '#ec4d36', '#faac25', '#148345', '#1b7cd3', '#9546aa', '#fb80ac', '#ffffff']
function paperDoll(c) {
  const { width: w, height: h } = c
  const g = brush(c)
  const data = g.getImageData(0, 0, w, h)
  const px = removeGround(data.data, w, h, 30)
  const rect = dataRect(px, w, h)
  if (!rect || rect[2] * rect[3] < 540) return null
  data.data.set(px)
  const src = pad(w, h)
  brush(src).putImageData(data, 0, 0)
  const [left, top, width, height] = rect,
    edge = 10,
    sticker = pad(width + 2 * edge, height + 2 * edge)
  const t = brush(sticker)
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 12)
    t.drawImage(src, edge - left + Math.cos(a) * 7, edge - top + Math.sin(a) * 7)
  t.globalCompositeOperation = 'source-in'
  t.fillStyle = '#fffdfa'
  t.fillRect(0, 0, sticker.width, sticker.height)
  t.globalCompositeOperation = 'source-over'
  t.drawImage(src, edge - left, edge - top)
  return { id: 'p' + crypto.getRandomValues(new Uint32Array(2)).join(''), img: sticker.toDataURL(), parts: [] }
}
export function makeDoll(done) {
  const d = panel(
    '畫出我的主角',
    `<div class="pPaint">${paint.map((color, i) => `<button type="button" data-w="pHue" data-v="${i}" style="--paint:${color}" aria-label="${['深藍', '紅', '黃', '綠', '藍', '紫', '粉紅', '擦膠'][i]}" aria-pressed="${i === 0}">${i === 7 ? icon('Eraser', 20) : ''}</button>`).join('')}</div>
 <div class="pPage"><canvas width="800" height="546" aria-label="畫紙"></canvas></div>
 <div class="pSize"><label>粗幼 <input aria-label="畫筆粗幼" type="range" min="4" max="58" value="16"></label>
 ${btn('pBack', '上一筆', 'Undo2', 'ghost')}</div>`,
    'pDraw',
    btn('pAgain', '重畫', 'RotateCcw', 'ghost') + btn('pReady', '上台！', 'Star', 'fill'),
  )
  const c = $('canvas', d),
    g = c.getContext('2d', { willReadFrequently: true })
  let hue = 0,
    pen = null,
    paths = [],
    committing = false
  protectDrawing(d, () => pen || paths.length)
  function line(p) {
    const a = p.points
    g.beginPath()
    g.lineCap = g.lineJoin = 'round'
    g.strokeStyle = p.color
    g.lineWidth = p.size
    g.moveTo(...a[0])
    if (a.length === 1) g.lineTo(a[0][0] + 0.01, a[0][1])
    for (let i = 1; i < a.length; i++) {
      const [x, y] = a[i - 1],
        [u, v] = a[i]
      if (i === a.length - 1) g.lineTo(u, v)
      else g.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2)
    }
    g.stroke()
  }
  function redraw() {
    g.fillStyle = 'white'
    g.fillRect(0, 0, c.width, c.height)
    paths.forEach(line)
    if (pen) line(pen)
    $('[data-w=pBack]', d).disabled = !paths.length
  }
  c.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || committing) return
    e.preventDefault()
    c.setPointerCapture(e.pointerId)
    pen = { color: paint[hue], size: +$('input', d).value, points: [mapPoint(e, c)] }
    redraw()
  }
  c.onpointermove = (e) => {
    if (!pen || !e.isPrimary) return
    const p = mapPoint(e, c),
      v = pen.points.at(-1)
    if (Math.hypot(p[0] - v[0], p[1] - v[1]) > 1) {
      pen.points.push(p)
      redraw()
    }
  }
  c.onpointerup = c.onpointercancel = (e) => {
    if (pen && e.isPrimary) {
      paths.push(pen)
      pen = null
      redraw()
    }
  }
  on(
    {
      pHue: (v) => {
        hue = +v
        $$('.pPaint button', d).forEach((b, i) => b.setAttribute('aria-pressed', i === hue))
      },
      pBack: () => {
        paths.pop()
        redraw()
      },
      pAgain: () => {
        if (paths.length) {
          paths.push({
            points: [
              [0, 0],
              [800, 546],
            ],
            color: 'white',
            size: 1670,
          })
          redraw()
        }
      },
      pReady: async () => {
        if (committing) return
        const actor = paperDoll(c)
        if (!actor) return tell('畫大一點，讓觀眾看得更清楚。')
        committing = true
        try {
          if (await done(actor)) d.close()
        } finally {
          committing = false
        }
      },
    },
    d,
  )
  redraw()
}
function portrait(c, id) {
  const f = getActor(id)
  if (!f) return
  const g = brush(c),
    r = 0.93 * Math.min(c.width / f.body.width, c.height / f.body.height)
  g.clearRect(0, 0, c.width, c.height)
  const stamp = (l) =>
    g.drawImage(
      l,
      (c.width - r * f.body.width) / 2,
      (c.height - r * f.body.height) / 2,
      f.body.width * r,
      f.body.height * r,
    )
  for (const q of f.pieces) stamp(q.layer)
  stamp(f.body)
}
export function repaintBook(ids) {
  $$('.pPlayers canvas').forEach((c, i) => portrait(c, ids[i]))
}
export function characterBook(api, done) {
  const ids = api.available()
  const d = panel(
    '這次誰是主角？',
    `<div class="pPlayers">${ids.map((id, i) => `<button type="button" data-w="pActor" data-v="${i}"><canvas width="238" height="166"></canvas>${esc(nick(id))}</button>`).join('')}<button data-w="pCreate" type="button"><i>${icon('Paintbrush', 36)}</i>自己畫</button></div>
 <label class="pWhole"><input type="checkbox" checked> 所有場景都換上這個主角</label>`,
    'pBook',
  )
  repaintBook(ids)
  const use = async (actor, all) => {
    const ok = await api.adopt(actor, all)
    if (ok) done()
    else tell('角色庫已滿。請在進階片場整理角色。')
    return ok
  }
  on(
    {
      pCreate: () => {
        const all = $('input', d).checked
        d.close()
        makeDoll((actor) => use(actor, all))
      },
      pActor: async (v) => {
        if (await use(ids[+v], $('input', d).checked)) d.close()
      },
    },
    d,
  )
}
