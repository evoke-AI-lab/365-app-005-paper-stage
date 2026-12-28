import { $, $$, on, btn, panel, esc, icon, tell, clamp, confirmBox } from './dom.js'
import { pickup } from '../../first-five/src/timeline.js'
import { prepareAudio, playingAudio } from '../../first-five/src/sound.js'
import { booth } from './ear.js'
import { stageFrame } from './playhouse.js'
import { lensName, focusAt, wide, safeFrame } from './dolly.js'
import { checkFrame, cameraAt } from './composition.js'
const stamp = (t) => t.toFixed(1) + 's'
const tip = {
  wide: '保留全景，讓同學看清角色和周圍發生的事。',
  track: '鏡頭會跟隨角色移動。你想讓觀眾留意誰？',
  push: '由全景慢慢推近主角，試將重點對白留到最後。',
  free: '選擇開始、中段或結尾。調整倍率後，拖動金框決定取景範圍。',
}
function sample(d) {
  let stopSound,
    raf = 0,
    running = false,
    serial = 0,
    onFinish
  const stop = () => {
    serial++
    if (raf) cancelAnimationFrame(raf)
    stopSound?.()
    stopSound = null
    raf = 0
    running = false
    onFinish?.()
    onFinish = null
  }
  const hidden = () => {
    if (document.hidden) stop()
  }
  document.addEventListener('visibilitychange', hidden)
  d.addEventListener(
    'close',
    () => {
      stop()
      document.removeEventListener('visibilitychange', hidden)
    },
    { once: true },
  )
  async function run(s, paint, done) {
    stop()
    const id = serial
    running = true
    onFinish = done
    try {
      await prepareAudio([s])
    } catch {
      tell('未能播放聲音，仍可預覽動作。')
    }
    if (!d.open || id !== serial) return
    try {
      stopSound = playingAudio([s])
    } catch {}
    const start = performance.now()
    function tick(now) {
      if (!d.open || id !== serial) return
      const t = clamp((now - start) / 1000, 0, s.duration)
      paint(t)
      if (t < s.duration) raf = requestAnimationFrame(tick)
      else stop()
    }
    tick(start)
  }
  return { stop, run, busy: () => running }
}
function frameWindow(g, lens) {
  const [x, y, k] = lens,
    w = 1280 / k,
    h = 720 / k,
    u = x - w * 0.5,
    v = y - h * 0.5
  g.save()
  g.beginPath()
  g.rect(0, 0, 1280, 720)
  g.rect(u, v, w, h)
  g.fillStyle = '#02081dab'
  g.fill('evenodd')
  g.strokeStyle = '#ffe8ac'
  g.lineWidth = 5
  g.strokeRect(u + 2, v + 2, w - 4, h - 4)
  g.lineWidth = 1.7
  g.strokeStyle = '#fff5'
  g.beginPath()
  for (const q of [1 / 3, 2 / 3]) {
    g.moveTo(u + w * q, v)
    g.lineTo(u + w * q, v + h)
    g.moveTo(u, v + h * q)
    g.lineTo(u + w, v + h * q)
  }
  g.stroke()
  g.strokeStyle = '#ffcf5c'
  g.lineWidth = 9
  for (const a of [0, 1])
    for (const b of [0, 1]) {
      const x = u + 4 + (w - 8) * a,
        y = v + 4 + (h - 8) * b
      g.beginPath()
      g.moveTo(x + (a ? -40 : 40), y)
      g.lineTo(x, y)
      g.lineTo(x, y + (b ? -40 : 40))
      g.stroke()
    }
  g.restore()
}
export function director(api) {
  const { shot: s, index, who, t } = api.here()
  let lens = structuredClone(s.lens || wide()),
    k = clamp(Math.round((2 * t) / s.duration), 0, 2),
    at = t
  lens.who = Math.min(lens.who, s.tracks.length - 1)
  if (!s.lens) lens.who = who
  const d = panel(
    '第 ' + (index + 1) + ' 幕　·　鏡頭',
    `
 <div class="lensModes" role="group" aria-label="運鏡方式">${Object.entries(lensName)
   .map(([id, name]) => btn('setLens', name, '', 'ghost', id))
   .join('')}</div>
 <div class="viewMonitor"><canvas width="1280" height="720" tabindex="0" aria-label="鏡頭預覽，自訂模式可拖動取景框或用方向鍵移動。"></canvas><span></span></div>
 <div class="cameraTime">${btn('demoLens', '播放運鏡', 'Play', 'only ghost')}<input id="lensTime" type="range" min="0" max="${s.duration}" step=".01" aria-label="鏡頭時間"><b></b></div>
 <div class="camBar">
 <div class="castFocus" hidden><label>跟拍 <select aria-label="跟拍角色">${s.tracks.map((tr, i) => `<option value="${i}">${tr.actor === 'fish' ? '金魚' : tr.actor === 'robot' ? '機械人' : '紙偶'} · ${i + 1}</option>`).join('')}</select></label></div>
 <div class="timeKey" hidden>${['開始', '中段', '結尾'].map((s, i) => btn('keyAt', s, '', 'ghost', i)).join('')}</div>
 <label class="camZoom"><span>倍率</span><input id="lensZoom" type="range" min="1" max="2.5" step=".01" aria-label="放大倍率"><b></b></label></div>
 <div class="camTest"><label><input id="lensFit" type="checkbox">保留主角全身</label><button data-w="riskFrame" class="frameWarning"></button><span role="status"></span></div><p class="camHint"></p>`,
    'cameraBox',
    btn('wCancel', '取消', '', 'ghost') + btn('saveLens', '套用至本幕', 'Check', 'fill'),
  )
  const c = $('.viewMonitor canvas', d),
    control = sample(d),
    bt = $('[data-w=demoLens]', d),
    time = $('#lensTime', d)
  const z = $('#lensZoom', d)
  let grab = null,
    risk = null,
    raf = 0
  function draw(preview = false) {
    const free = lens.mode === 'free' && !preview
    const window = cameraAt(s, at, lens)
    stageFrame(c, s, pickup(s, at), -1, 1, !free, at, false, free ? wide() : lens)
    if (free) frameWindow(c.getContext('2d'), window)
    $('.viewMonitor span', d).textContent = (free ? '構圖' : '成片') + '　' + window[2].toFixed(2) + '×'
    $('.cameraTime b', d).textContent = stamp(at)
    time.value = at
    c.dataset.frame = free ? 'active' : 'view'
  }
  function analyse() {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      if (!d.open) return
      risk = checkFrame(s, lens)
      const b = $('[data-w=riskFrame]', d),
        text = $('.camTest span', d)
      b.hidden = !risk
      b.textContent = risk ? '查看 ' + stamp(risk.t) + ' · ' +
        (risk.absent ? '主角完全出框' : risk.out ? '主角越過舞台邊' : '主角部分出框') : ''
      text.hidden = !!risk
      if (!risk) text.textContent = '抽查未見出框'
    })
  }
  function refresh() {
    const free = lens.mode === 'free'
    $('#lensFit', d).checked = !!lens.fit
    $('.camTest label', d).hidden = lens.mode === 'wide'
    analyse()
    for (const a of $$('[data-w=setLens]', d)) a.setAttribute('aria-pressed', String(a.dataset.v === lens.mode))
    for (const a of $$('[data-w=keyAt]', d)) a.setAttribute('aria-pressed', String(+a.dataset.v === k))
    $('.timeKey', d).hidden = !free
    $('.castFocus', d).hidden = s.tracks.length === 1 || free || lens.mode === 'wide'
    $('.castFocus select', d).value = lens.who
    $('.camZoom', d).hidden = lens.mode === 'wide'
    z.value = free ? lens.keys[k][2] : lens.power
    $('.camZoom b', d).textContent = (+z.value).toFixed(2) + '×'
    $('.camHint', d).textContent = tip[lens.mode]
    draw()
  }
  function editPoint(x, y) {
    const a = lens.keys[k]
    at = k * s.duration * 0.5
    lens.keys[k] = safeFrame([x, y, a[2]])
    draw()
    analyse()
  }
  function idle() {
    bt.innerHTML = icon('Play')
    bt.setAttribute('aria-label', '播放運鏡')
    bt.title = '播放運鏡'
    if (lens.mode === 'free') at = k * s.duration * 0.5
    if (d.open) refresh()
  }
  function toggle() {
    if (control.busy()) return control.stop()
    bt.innerHTML = icon('Pause')
    bt.setAttribute('aria-label', '停止預覽')
    bt.title = '停止預覽'
    control.run(
      s,
      (t) => {
        at = t
        draw(true)
      },
      idle,
    )
  }
  on(
    {
      setLens: (m) => {
        control.stop()
        if (m === 'free' && lens.mode !== 'free') {
          lens.keys = [0, 0.5, 1].map((t) => focusAt(s, t * s.duration, lens))
          if (lens.keys.every((q) => q[2] === 1))
            lens.keys = [
              [640, 360, 1.14],
              [640, 360, 1.45],
              [640, 360, 1.8],
            ]
          at = k * s.duration * 0.5
        }
        if (m !== lens.mode) lens.fit = m !== 'free'
        lens.mode = m
        refresh()
      },
      keyAt: (v) => {
        control.stop()
        k = +v
        at = k * s.duration * 0.5
        refresh()
      },
      riskFrame: () => {
        control.stop()
        if (!risk) return
        at = risk.t
        k = Math.round((2 * at) / s.duration)
        refresh()
        draw(true)
      },
      demoLens: toggle,
      wCancel: () => d.close(),
      saveLens: () => {
        control.stop()
        api.setLens(lens)
        d.close()
        tell('已套用' + lensName[lens.mode] + '。排練時使用全景。播放和匯出時會使用新鏡頭。')
      },
    },
    d,
  )
  $('#lensFit', d).onchange = (e) => {
    const value = e.target.checked
    control.stop()
    lens.fit = value
    refresh()
  }
  $('.castFocus select', d).onchange = (e) => {
    control.stop()
    lens.who = +e.target.value
    refresh()
  }
  z.oninput = (e) => {
    const next = +e.target.value
    control.stop()
    if (lens.mode === 'free') {
      at = k * s.duration * 0.5
      lens.keys[k] = safeFrame([...lens.keys[k].slice(0, 2), next])
    } else lens.power = next
    refresh()
  }
  time.oninput = (e) => {
    const to = +e.target.value
    control.stop()
    at = to
    k = Math.round((at / s.duration) * 2)
    refresh()
  }
  c.onpointerdown = (e) => {
    if (lens.mode !== 'free' || control.busy() || !e.isPrimary) return
    c.setPointerCapture(e.pointerId)
    const [x, y] = lens.keys[k]
    grab = { dx: e.clientX, dy: e.clientY, x, y }
    at = k * s.duration * 0.5
    draw()
  }
  c.onpointermove = (e) => {
    if (!grab || !e.isPrimary) return
    editPoint(
      grab.x + ((e.clientX - grab.dx) * 1280) / c.clientWidth,
      grab.y + ((e.clientY - grab.dy) * 720) / c.clientHeight,
    )
  }
  c.onpointerup =
    c.onpointercancel =
    c.onlostpointercapture =
      () => {
        grab = null
      }
  c.onkeydown = (e) => {
    if (e.key === ' ') {
      e.preventDefault()
      toggle()
      return
    }
    if (!e.key.startsWith('Arrow') || lens.mode !== 'free' || control.busy()) return
    e.preventDefault()
    const [x, y] = lens.keys[k],
      [sx, sy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    editPoint(x + sx * 16, y + sy * 16)
  }
  if (lens.mode === 'free') at = k * s.duration * 0.5
  refresh()
}
export function compareTakes(api, old, swap, clear) {
  const { shot: live, index } = api.here(),
    sides = [old.data, live],
    number = ['A', 'B']
  const both = sides.every((s) => s.audio)
  const blind = both && sides[0].audio !== sides[1].audio
  const d = panel(
    '要保留哪次演出？',
    `<div class="tryBlind"><p class="wminor">哪次演出的轉身、停頓或語氣令同學更容易明白？${blind ? '' : both ? '兩個版本使用同一段錄音。' : '兩個版本使用不同錄音時，便可盲聽比較。'}</p>${blind ? btn('blind', '盲聽', 'Headphones') : ''}</div>
 <div class="rushPair">${sides
   .map(
     (s, i) => `<article class="rush">
 <div><b>${number[i]}　${i ? '目前' : '上一次'}</b><span>${lensName[s.lens?.mode || 'wide']} · ${stamp(s.duration)}</span></div>
 <canvas width="960" height="540" aria-label="${number[i]} 版"></canvas>
 <div class="rushText">${esc(s.line) || '未寫對白'}</div>
 <div><span>${s.audio ? '已配音' : '未配音'}</span>${btn('tryTake', '播放 ' + number[i], 'Play', 'ghost', i)}</div></article>`,
   )
   .join('')}</div>
 <label class="cameraTime"><span>一起看</span><input id="rushAt" type="range" min="0" max="1" step=".005" value=".5" aria-label="同步觀看兩個版本"><b>50%</b></label>
 <p class="wminor">A 暫存在本頁。另存故事和匯出時只包含 B。選 A 可交換兩個版本，之後仍可換回。</p>`,
    'rushBox',
    btn('clearOld', '清除 A', 'Trash2', 'ghost') +
      btn('tryOld', '用 A') +
      btn('keepLive', '用 B', 'Check', 'fill'),
  )
  const control = sample(d),
    c = $$('.rush canvas', d)
  function paint(f) {
    sides.forEach((s, i) => {
      const t = f * s.duration
      stageFrame(c[i], s, pickup(s, t), -1, 1, true, t)
    })
    $('#rushAt', d).value = f
    $('.cameraTime b', d).textContent = Math.round(100 * f) + '%'
  }
  function clearBtns() {
    for (const b of $$('[data-w=tryTake]', d)) {
      b.setAttribute('aria-pressed', 'false')
      b.innerHTML = icon('Play') + '<span>播放 ' + number[b.dataset.v] + '</span>'
      b.setAttribute('aria-label', '播放 ' + number[b.dataset.v])
    }
  }
  on(
    {
      blind: () => {
        control.stop()
        booth(sides)
      },
      tryTake: (v, el) => {
        const was = el.getAttribute('aria-pressed') === 'true'
        control.stop()
        if (was) return
        el.innerHTML = icon('Pause') + '<span>停止</span>'
        el.setAttribute('aria-pressed', 'true')
        el.setAttribute('aria-label', '停止')
        control.run(sides[+v], (t) => paint(t / sides[+v].duration), clearBtns)
      },
      keepLive: () => d.close(),
      tryOld: () => {
        control.stop()
        if (swap(index)) d.close()
      },
      clearOld: async () => {
        control.stop()
        if (await confirmBox('清除暫存？', '會保留目前的 B 版。清除後便無法換回 A。', '清除 A')) {
          clear()
          d.close()
        }
      },
    },
    d,
  )
  $('#rushAt', d).oninput = (e) => {
    control.stop()
    paint(+e.target.value)
  }
  paint(0.5)
}
