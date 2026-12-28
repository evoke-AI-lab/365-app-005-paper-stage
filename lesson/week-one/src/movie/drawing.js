import { panel, btn, icon, $, $$, tell } from '../dom.js'
import { pad, mapPoint } from '../local-studio.js'
import { clamp } from './model.js'
import { protectDrawing } from '../../../first-five/src/puppet-draft.js'

export const colors = [
  '#fff9eb',
  '#1d253b',
  '#ff6158',
  '#ff984b',
  '#ffd359',
  '#56dba2',
  '#52c8f6',
  '#6484ff',
  '#ae8bfa',
  '#ef81c7',
]
const names = ['米白', '深藍', '紅', '橙', '黃', '綠', '天藍', '藍', '紫', '粉紅']
export const swatches = (color, attr = 'data-hue') =>
  colors
    .map(
      (v, i) =>
        '<button type="button" ' +
        attr +
        '="' +
        v +
        '" aria-label="' +
        names[i] +
        '" title="' +
        names[i] +
        '" style="--hue:' +
        v +
        '" aria-pressed="' +
        (v === color) +
        '"></button>',
    )
    .join('')
const tools = [
  ['pen', '畫筆', 'PenLine'],
  ['rub', '擦膠', 'Eraser'],
  ['line', '直線', 'Minus'],
  ['rect', '方形', 'Square'],
  ['oval', '圓形', 'Circle'],
  ['star', '星星', 'Star'],
  ['heart', '心形', 'Heart'],
  ['arrow', '箭嘴', 'MoveRight'],
]

function stroke(g, step) {
  const { points: p, size, color, tool, fill } = step
  const [x, y] = p[0],
    [u, v] = p.at(-1)
  g.save()
  g.fillStyle = g.strokeStyle = color
  g.lineCap = g.lineJoin = 'round'
  g.lineWidth = size
  g.beginPath()
  const pen = tool === 'pen' || tool === 'rub'
  if (pen) {
    if (tool === 'rub') g.globalCompositeOperation = 'destination-out'
    g.moveTo(x, y)
    for (let i = 1; i < p.length - 1; i++) {
      const [a, b] = p[i],
        [c, d] = p[i + 1]
      g.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2)
    }
    g.lineTo(u + 0.01, v)
  } else if (tool === 'line' || tool === 'arrow') {
    g.moveTo(x, y)
    g.lineTo(u, v)
    if (tool === 'arrow') {
      const a = Math.atan2(v - y, u - x),
        r = clamp(Math.hypot(u - x, v - y) * 0.36, 12, 80)
      for (const k of [-0.6, 0.6]) {
        g.moveTo(u, v)
        g.lineTo(u - Math.cos(a + k) * r, v - Math.sin(a + k) * r)
      }
    }
  } else if (tool === 'rect')
    g.roundRect(
      Math.min(x, u),
      Math.min(y, v),
      Math.abs(x - u),
      Math.abs(y - v),
      Math.min(22, Math.abs(u - x) / 3, Math.abs(v - y) / 3),
    )
  else if (tool === 'oval')
    g.ellipse((x + u) / 2, (y + v) / 2, Math.abs(u - x) / 2, Math.abs(v - y) / 2, 0, 0, Math.PI * 2)
  else if (tool === 'star') {
    const cx = (x + u) / 2,
      cy = (y + v) / 2
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5,
        r = j % 2 ? 0.49 : 1
      g[j ? 'lineTo' : 'moveTo'](
        cx + ((r * Math.abs(u - x)) / 2) * Math.sin(a),
        cy - ((r * Math.abs(v - y)) / 2) * Math.cos(a),
      )
    }
    g.closePath()
  } else {
    const l = Math.min(x, u),
      t = Math.min(y, v),
      w = Math.abs(x - u),
      h = Math.abs(y - v)
    g.moveTo(l + w / 2, t + h)
    g.bezierCurveTo(l - w * 0.55, t + h * 0.25, l + w * 0.28, t - h * 0.28, l + w / 2, t + h * 0.18)
    g.bezierCurveTo(l + w * 0.72, t - h * 0.28, l + w * 1.55, t + h * 0.25, l + w / 2, t + h)
    g.closePath()
  }
  if (fill && !pen && !['line', 'arrow'].includes(tool)) g.fill()
  g.stroke()
  g.restore()
}
export function drawingImage(steps) {
  const c = pad(960, 700),
    g = c.getContext('2d', { willReadFrequently: true })
  steps.forEach((s) => stroke(g, s))
  const px = g.getImageData(0, 0, c.width, c.height).data
  let l = c.width,
    r = 0,
    t = c.height,
    b = 0
  for (let i = 3; i < px.length; i += 4)
    if (px[i] > 10) {
      const x = (i >> 2) % c.width,
        y = Math.floor((i >> 2) / c.width)
      if (x < l) l = x
      if (x > r) r = x
      if (y < t) t = y
      if (y > b) b = y
    }
  if (r < l || b < t) return null
  const out = pad(r - l + 5, b - t + 5)
  out.getContext('2d').drawImage(c, 2 - l, 2 - t)
  return out
}

export function sketch(start, done) {
  let steps = structuredClone(start || []),
    redo = [],
    tool = 'pen',
    hue = colors[1],
    now = null
  const d = panel(
    start ? '修改圖畫' : '畫一個新角色',
    '<div class="mvPens">' +
      tools
        .map(
          ([key, name, ic]) =>
            '<button type="button" data-tool="' +
            key +
            '" title="' +
            name +
            '" aria-label="' +
            name +
            '" aria-pressed="' +
            (key === tool) +
            '">' +
            icon(ic, 20) +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="mvPaper"><canvas width="960" height="700" aria-label="透明畫紙，拖動畫筆或圖形"></canvas></div>' +
      '<div class="mvInks">' +
      swatches(hue) +
      '</div>' +
      '<div class="mvPenOptions"><label>粗幼 <input type="range" min="3" max="86" value="16" aria-label="畫筆粗幼"></label><label><input type="checkbox" checked> 填色</label></div>',
    'mvSketch',
    btn('skUndo', '上一筆', 'Undo2', 'only ghost') +
      btn('skRedo', '重做', 'Redo2', 'only ghost') +
      btn('skClear', '重畫', 'RotateCcw', 'ghost') +
      btn('skAdd', start ? '套用' : '加到畫面', 'Check', 'fill'),
  )
  const canvas = $('canvas', d),
    g = canvas.getContext('2d')
  const initial = steps.slice()
  protectDrawing(d, () => now || steps.length !== initial.length || steps.some((step, i) => step !== initial[i]))
  const history = pad(canvas.width, canvas.height),
    h = history.getContext('2d')
  function draw() {
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.drawImage(history, 0, 0)
    if (now) stroke(g, now)
  }
  function update() {
    h.clearRect(0, 0, canvas.width, canvas.height)
    steps.forEach((s) => stroke(h, s))
    $('[data-w=skUndo]', d).disabled = !steps.length
    $('[data-w=skClear]', d).disabled = !steps.length
    $('[data-w=skRedo]', d).disabled = !redo.length
    $('[data-w=skAdd]', d).disabled = !steps.length
    draw()
  }
  function choose(group, key) {
    for (const el of $$(group, d))
      el.setAttribute('aria-pressed', el.matches(group.slice(0, -1) + '="' + key + '"]'))
  }
  d.addEventListener('click', (e) => {
    const el = e.target.closest('button')
    if (!el || now) return
    const { w, tool: key, hue: color } = el.dataset
    if (key) choose('[data-tool]', (tool = key))
    if (color) {
      choose('[data-hue]', (hue = color))
      if (tool === 'rub') choose('[data-tool]', (tool = 'pen'))
    }
    if (w === 'skUndo') redo.push(steps.pop())
    if (w === 'skRedo') steps.push(redo.pop())
    if (w === 'skClear') {
      redo.push(...steps.reverse())
      steps = []
    }
    if (w === 'skAdd') {
      if (!drawingImage(steps)) return tell('先在畫紙上畫一筆。')
      if (done(steps) !== false) d.close()
    }
    if (w) update()
  })
  const point = (e) => mapPoint(e, canvas).map((n, i) => Math.round(clamp(n, 0, i ? 700 : 960)))
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || now) return
    if (steps.length >= 500) return tell('畫紙已有 500 筆。請先加到畫面。')
    canvas.setPointerCapture(e.pointerId)
    now = {
      tool,
      color: hue,
      size: +$('input[type=range]', d).value,
      fill: $('input[type=checkbox]', d).checked,
      points: [point(e)],
    }
    draw()
  }
  canvas.onpointermove = (e) => {
    if (!now || !canvas.hasPointerCapture(e.pointerId)) return
    const q = point(e),
      [x, y] = now.points.at(-1)
    if (Math.hypot(x - q[0], y - q[1]) < 1) return
    if (tool === 'pen' || tool === 'rub') {
      if (now.points.length < 4096) now.points.push(q)
    } else now.points[1] = q
    draw()
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (!now || !e.isPrimary) return
        if (e.type === 'pointerup') {
          canvas.onpointermove(e)
          steps.push(now)
          redo = []
        }
        now = null
        update()
      }
  d.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      $(e.shiftKey ? '[data-w=skRedo]' : '[data-w=skUndo]', d).click()
    }
  })
  update()
}
