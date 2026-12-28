import { $, $$, canvas, point, dialog, onActions, btn, clamp, ensure, photo, pick } from './ui.js'
import { protectDrawing } from './puppet-draft.js'
import { dataRect, removeGround } from './paper.js'
import { lasso } from './stage.js'
function scalePoint(e, el) {
  let p = point(e, el)
  return [Math.round(clamp(p.x, 0, el.width - 1)), Math.round(clamp(p.y, 0, el.height - 1))]
}
function stroke(g, from, to, width, color) {
  g.save()
  g.strokeStyle = color
  g.lineWidth = width
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(...from)
  g.lineTo(to[0] + 0.01, to[1] + 0.01)
  g.stroke()
  g.restore()
}
export function blankDrawing(next) {
  const d = dialog(
    '畫一個新主角',
    `<div class="stack"><div class="wrap inkbar">${['#282534', '#e34a21', '#faa914', '#00896c', '#1389da', '#7a37b8', '#ffffff'].map((z, i) => `<button data-paint="${z}" style="--paint:${z}" aria-pressed="${i === 0}" aria-label="${['墨黑', '朱紅', '橙黃', '松綠', '天藍', '紫色', '白色擦膠'][i]}"></button>`).join('')}${btn('wipe', '復原', 'Undo2', 'sq')}<input type="range" min="4" max="65" value="15" aria-label="筆觸粗幼"></div><canvas class="drawing" width="820" height="660"></canvas></div>`,
    { foot: btn('close', '取消') + btn('painted', '剪出紙偶', 'Scissors', 'primary') },
  )
  const el = $('canvas', d),
    g = el.getContext('2d', { willReadFrequently: true })
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 820, 660)
  let color = '#282534',
    prev = null,
    hist = []
  function hasInk() {
    const pixels = g.getImageData(0, 0, el.width, el.height).data
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] < 250 || pixels[i + 1] < 250 || pixels[i + 2] < 250) return true
    }
    return false
  }
  protectDrawing(d, hasInk)
  $$('[data-paint]', d).forEach(
    (b) =>
      (b.onclick = () => {
        color = b.dataset.paint
        $$('[data-paint]', d).forEach((c) => c.setAttribute('aria-pressed', String(c === b)))
      }),
  )
  el.onpointerdown = (e) => {
    if (!e.isPrimary) return
    el.setPointerCapture(e.pointerId)
    prev = scalePoint(e, el)
    hist.push(g.getImageData(0, 0, 820, 660))
    if (hist.length > 10) hist.shift()
    el.onpointermove(e)
  }
  el.onpointermove = (e) => {
    if (!prev || !e.isPrimary) return
    let p = scalePoint(e, el)
    stroke(g, prev, p, +$('input', d).value, color)
    prev = p
  }
  el.onpointerup = el.onpointercancel = () => (prev = null)
  onActions(
    {
      wipe: () => {
        if (hist.length) g.putImageData(hist.pop(), 0, 0)
      },
      painted: () => {
        ensure(hasInk(), '畫紙還是空白的。請先用彩色畫筆畫出主角。')
        $('.fault', d)?.remove()
        // Cancel in the cutting room returns to this exact drawing.
        next(el, () => d.close())
      },
    },
    d,
  )
}
export async function importDrawing(next, camera = false) {
  const f = await pick(undefined, camera)
  if (f) next(await photo(f, 960))
}
export function cutout(src, done, finishDrawing) {
  const w = src.width,
    h = src.height
  const raw = src.getContext('2d').getImageData(0, 0, w, h)
  const layers = canvas(w, h),
    g = layers.getContext('2d', { willReadFrequently: true })
  let parts = [],
    cut = null,
    pending = false,
    mode = 'lasso',
    op = null,
    tolerance = 50,
    brushes = []
  const d = dialog(
    '剪出可活動的部位',
    `<div class="stack"><div class="spread">
 <div class="segments">${btn('lasso', '圈關節', 'Scissors')}${btn('eraser', '擦走', 'Eraser')}${btn('pen', '修補', 'Pencil')}</div>
 ${btn('revert', '復原', 'Undo2', 'sq')}</div>
 <div class="cutspace"><canvas width="${w}" height="${h}"></canvas></div>
 <p class="cutmsg" role="status"></p><label class="line ground"><span>去紙底</span><input type="range" value="50" min="0" max="145"><output></output></label>
 <p class="fine">請在白紙上畫畫，並在光線均勻的地方拍攝。調至 0 可保留背景。即使不加關節，也能移動整個角色。</p></div>`,
    { cls: 'cutdialog', foot: btn('close', '取消') + btn('finish', '放上舞台', 'Check', 'primary') },
  )
  const el = $('canvas', d),
    ctx = el.getContext('2d'),
    msg = $('.cutmsg', d)
  function base() {
    const arr = removeGround(raw.data, w, h, tolerance)
    g.putImageData(new ImageData(arr, w, h), 0, 0)
    for (const s of brushes) brush(s)
  }
  function brush(s) {
    g.save()
    g.beginPath()
    g.arc(...s.p, Math.max(w, h) * 0.022, 0, Math.PI * 2)
    g.clip()
    if (s.mode === 'eraser') g.clearRect(0, 0, w, h)
    else g.drawImage(src, 0, 0)
    g.restore()
  }
  function display() {
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(layers, 0, 0)
    const width = w / Math.max(el.clientWidth, 50)
    for (const p of [...parts, ...(cut ? [{ path: cut }] : [])]) {
      ctx.lineWidth = 2.2 * width
      ctx.strokeStyle = '#fa9913'
      ctx.fillStyle = '#ffc33b59'
      lasso(ctx, p.path)
      ctx.fill()
      ctx.stroke()
      if (p.pin) {
        ctx.beginPath()
        ctx.arc(...p.pin, width * 7, 0, Math.PI * 2)
        ctx.fillStyle = '#fff'
        ctx.fill()
        ctx.stroke()
      }
    }
    if (pending) msg.textContent = '在圈的邊緣點選轉軸位置，例如肩膀或樹枝的根部。'
    else if (mode === 'lasso')
      msg.textContent = parts.length
        ? '已加 ' + parts.length + ' 個關節。可以再圈一個，或者放上舞台。'
        : '用手指圈出想活動的部位，例如整隻手。'
    else msg.textContent = mode === 'eraser' ? '掃走背景或者多餘筆跡。' : '塗上需要修補的地方。'
    $('[data-do=finish]', d).disabled = pending
    $('.ground output', d).textContent = String(tolerance)
    for (const k of ['lasso', 'pen', 'eraser'])
      $('[data-do=' + k + ']', d).setAttribute('aria-pressed', String(mode === k))
  }
  function setMode(k) {
    cut = null
    pending = false
    mode = k
    display()
  }
  $('.ground input', d).oninput = (e) => {
    tolerance = +e.target.value
    base()
    display()
  }
  let undo = []
  protectDrawing(d, () => cut || undo.length || tolerance !== 50, '剪裁修改')
  el.onpointerdown = (e) => {
    if (!e.isPrimary) return
    const p = scalePoint(e, el)
    if (pending) {
      let handle = cut.reduce((q, z) =>
        Math.hypot(z[0] - p[0], z[1] - p[1]) > Math.hypot(q[0] - p[0], q[1] - p[1]) ? z : q,
      )
      parts.push({ path: cut, pin: p, handle })
      undo.push('part')
      pending = false
      cut = null
      display()
      return
    }
    if (mode === 'lasso' && parts.length >= 5) {
      msg.textContent = '可加入五個關節。按「復原」可修改上一個。'
      return
    }
    el.setPointerCapture(e.pointerId)
    op = e.pointerId
    if (mode === 'lasso') {
      cut = [p]
      display()
    } else {
      undo.push(brushes.length)
      el.onpointermove(e)
    }
  }
  el.onpointermove = (e) => {
    if (e.pointerId !== op) return
    const p = scalePoint(e, el)
    if (mode === 'lasso') {
      if (cut.length >= 512) cut = cut.filter((_, i) => i % 2 === 0)
      cut.push(p)
    } else {
      const a = brushes.length > undo.at(-1) ? brushes.at(-1).p : p
      const count = 1 + Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / (Math.max(w, h) * 0.017))
      for (let i = 1; i <= count; i++) {
        const s = { p: p.map((v, j) => a[j] + ((v - a[j]) * i) / count), mode }
        brushes.push(s)
        brush(s)
      }
    }
    display()
  }
  el.onpointerup = el.onpointercancel = (e) => {
    if (e.pointerId !== op) return
    op = null
    if (!cut) return
    if (cut.length >= 3 && e.type === 'pointerup') {
      const path = new Path2D()
      lasso(path, cut)
      let hits = 0,
        overlap = false
      const data = g.getImageData(0, 0, w, h).data
      const prior = parts.map((p) => {
        const a = new Path2D()
        lasso(a, p.path)
        return a
      })
      for (let y = 0; y < h; y += 3)
        for (let x = 0; x < w; x += 3)
          if (data[(y * w + x) * 4 + 3] > 80 && ctx.isPointInPath(path, x, y)) {
            hits++
            if (prior.some((a) => ctx.isPointInPath(a, x, y))) overlap = true
          }
      if (hits > 5 && !overlap) pending = true
      else {
        cut = null
        display()
        msg.textContent = overlap ? '關節不可重疊。請重新圈另一部分。' : '圈內筆跡不足，請把圈畫大一點。'
        return
      }
    } else cut = null
    display()
  }
  onActions(
    {
      lasso: () => setMode('lasso'),
      pen: () => setMode('pen'),
      eraser: () => setMode('eraser'),
      revert: () => {
        if (cut) {
          cut = null
          pending = false
        } else {
          const a = undo.pop()
          if (a === 'part') parts.pop()
          else if (typeof a === 'number') {
            brushes.length = a
            base()
          }
        }
        display()
      },
      finish: async () => {
        if (pending || op !== null) return
        const box = dataRect(g.getImageData(0, 0, w, h).data, w, h)
        ensure(box && box[2] > 4 && box[3] > 4, '看不見紙偶。試試調低去除背景的強度，或多畫幾筆。')
        const [x, y, tw, th] = box,
          c = canvas(tw, th),
          offset = ([a, b]) => [clamp(a - x, 0, tw), clamp(b - y, 0, th)]
        c.getContext('2d').drawImage(layers, -x, -y)
        const out = parts.map((p) => ({
          pin: offset(p.pin),
          handle: offset(p.handle),
          path: p.path.map(offset),
        }))
        const actor = {
          id: 'p' + crypto.getRandomValues(new Uint32Array(2)).join(''),
          img: c.toDataURL(),
          parts: out,
        }
        await done(actor)
        d.close()
        finishDrawing?.()
      },
    },
    d,
  )
  base()
  display()
}
