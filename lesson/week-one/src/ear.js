// icons: Headphones
import { $, $$, panel, on, btn, icon, tell, clamp } from './dom.js'
import { dataBytes } from '../../first-five/src/ui.js'
import { audioContext } from '../../first-five/src/sound.js'
import { pickup } from '../../first-five/src/timeline.js'
import { stageFrame } from './playhouse.js'
import { peaks, excerpt } from './syllables.js'
const seconds = (v) => v.toFixed(2) + ' 秒'
const key = ['X', 'Y']
function paintWave(c, band, limit, span, gain) {
  const g = c.getContext('2d'),
    w = c.width,
    h = c.height
  g.clearRect(0, 0, w, h)
  g.fillStyle = '#ffffff0f'
  g.fillRect(0, 0, (w * limit) / span, h)
  g.fillStyle = '#728491'
  g.fillRect(0, h / 2 - 1, (limit / span) * w, 2)
  g.fillStyle = '#b6cfda3a'
  for (let i = 1; i < span; i++) g.fillRect((w * i) / span, 0, 1.4, h)
  const inc = w / band.length
  for (const [i, a] of band.entries()) {
    if (!a) continue
    const height = Math.max(2, gain * a * h * 0.85)
    g.beginPath()
    g.roundRect(i * inc, (h - height) / 2, inc * 0.72, height, inc * 0.36)
    g.fillStyle = '#aeeadb'
    g.fill()
  }
}
export function booth(sides) {
  const order = Math.random() < 0.5 ? [0, 1] : [1, 0]
  let serial = 0,
    index = -1,
    raf = 0,
    startedAt = 0,
    offset = 0,
    source,
    ready = false,
    reveal = false,
    ac,
    span = 1
  const decoded = [],
    heard = [false, false],
    marks = [null, null],
    ends = []
  const d = panel(
    '先聽兩次，有何不同？',
    `<div class="blindInvite" role="status">兩段錄音已打亂次序。聽到轉折時按「標記」，或聽完後再選擇位置。</div>
 <div class="tapeRows">${key
   .map(
     (k, i) => `<article class="tape">
 <div class="tapeBar"><h3>${k}</h3><b>未聽</b>${btn('listen', '聽 ' + k, 'Play', '', i)}</div>
 <div class="soundAxis">
 <canvas aria-hidden="true" width="1360" height="168"></canvas><i class="playLine" hidden></i><i class="cuePoint" hidden></i>
 <input type="range" step=".01" min="0" max="1" value="0" disabled aria-label="${k} 記號位置">
 </div>
 <div class="tapeDock"><span aria-live="polite">尚未標記</span>${btn('markEar', '標記', 'MapPin', '', i, 'disabled') + btn('loopCue', '聽這段', 'Rewind', '', i, 'disabled')}</div>
 <div class="tapeFrame" hidden><canvas width="800" height="450"></canvas></div></article>`,
   )
   .join('')}</div>
 <p class="earNote">聽完兩段就會顯示波形。可以拖動記號，重聽前後各 0.6 秒。</p>`,
    'earRoom',
    btn('returnEar', '返回對照', 'ArrowLeft', 'ghost') + btn('eyeEar', '揭開畫面', 'Eye', 'fill', '', 'disabled'),
  )
  const cards = $$('.tape', d),
    tip = $('.blindInvite', d)
  const stop = () => {
    serial++
    cancelAnimationFrame(raf)
    if (source) {
      source.onended = null
      try {
        source.stop()
      } catch {}
      source.disconnect()
      source = null
    }
    if (index >= 0) {
      const r = cards[index],
        b = $('[data-w=listen]', r)
      b.setAttribute('aria-label', '聽 ' + key[index])
      b.innerHTML = icon('Play') + '<span>聽 ' + key[index] + '</span>'
      $('.playLine', r).hidden = true
      $('.tapeBar b', r).textContent = heard[index] ? '已聽' : '未聽完'
      $('[data-w=markEar]', r).disabled = true
    }
    index = -1
  }
  function pin(i, p) {
    if (!ready) return
    const point = (marks[i] = clamp(p, 0, ends[i]))
    const card = cards[i],
      cursor = $('.cuePoint', card)
    cursor.style.left = (point / span) * 100 + '%'
    cursor.hidden = false
    const input = $('input', card)
    input.value = point
    input.setAttribute('aria-valuetext', seconds(point))
    $('.tapeDock span', card).textContent = seconds(point)
    $('[data-w=loopCue]', card).disabled = false
    if (reveal) frame(i, point)
  }
  function frame(i, t) {
    const s = sides[order[i]],
      c = $('.tapeFrame canvas', cards[i])
    stageFrame(c, s, pickup(s, t), -1, 1, true, t)
  }
  function proof() {
    if (!heard.every(Boolean)) return
    d.classList.add('hasHeard')
    if (!reveal) tip.textContent = '兩條波形使用相同的時間刻度。點選空隙，細聽前後幾個字。'
    $('[data-w=eyeEar]', d).disabled = false
  }
  function timeNow(i) {
    return clamp(offset + ac.currentTime - startedAt, 0, ends[i])
  }
  async function play(i, short) {
    const previous = index
    stop()
    if (!short && i === previous) return
    const run = serial
    index = i
    try {
      ac = audioContext()
      await ac.resume()
      if (!ready) {
        const buffers = await Promise.all(order.map((j) => ac.decodeAudioData(dataBytes(sides[j].audio).buffer)))
        if (!d.open || run !== serial) return
        buffers.forEach((b, k) => {
          decoded[k] = b
          ends[k] = Math.min(b.duration, sides[order[k]].duration)
        })
        span = Math.max(...ends)
        const waves = decoded.map((a, i) => peaks(a.getChannelData(0), a.sampleRate, span, ends[i], 236))
        const gain = 1 / Math.max(0.01, ...waves[0], ...waves[1])
        cards.forEach((card, j) => {
          paintWave($('.soundAxis canvas', card), waves[j], ends[j], span, gain)
          const input = $('input', card)
          input.max = span
          input.disabled = false
          input.oninput = () => pin(j, +input.value)
        })
        ready = true
      }
      if (!d.open || run !== serial) return
      const r = cards[i],
        bar = $('.playLine', r),
        b = $('[data-w=listen]', r)
      const [a, z] = short ? excerpt(marks[i], ends[i]) : [0, ends[i]]
      source = ac.createBufferSource()
      source.buffer = decoded[i]
      source.connect(ac.destination)
      offset = a
      startedAt = ac.currentTime
      source.onended = () => {
        if (!d.open || run !== serial) return
        if (!short) heard[i] = true
        stop()
        proof()
        if (reveal) frame(i, marks[i] ?? 0)
      }
      source.start(startedAt, a, z - a)
      $('.tapeBar b', r).textContent = short ? '重聽' : '播放中'
      b.setAttribute('aria-label', '停止')
      b.innerHTML = icon('Pause') + '<span>停止</span>'
      $('[data-w=markEar]', r).disabled = false
      bar.hidden = false
      function tick() {
        if (!d.open || run !== serial) return
        const pos = timeNow(i)
        bar.style.left = (pos / span) * 100 + '%'
        if (reveal) frame(i, pos)
        raf = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      if (run === serial) {
        stop()
        tell('未能開啟錄音，請檢查檔案，再試一次。')
      }
    }
  }
  function identify() {
    stop()
    reveal = true
    tip.textContent = '答案已揭曉。觀察標記位置的動作，說說單聽聲音和觀看畫面的感受有何不同。'
    cards.forEach((card, i) => {
      $('.tapeBar h3', card).textContent = key[i] + ' · ' + ['A', 'B'][order[i]] + ' 版'
      $('.tapeFrame', card).hidden = false
      frame(i, marks[i] ?? 0)
    })
    $('[data-w=eyeEar]', d).hidden = true
  }
  on(
    {
      listen: (v) => play(+v, false),
      markEar: (v) => {
        if (+v === index) pin(index, timeNow(index))
      },
      loopCue: (v) => play(+v, true),
      eyeEar: identify,
      returnEar: () => d.close(),
    },
    d,
  )
  const hide = () => {
    if (document.hidden) stop()
  }
  document.addEventListener('visibilitychange', hide)
  d.addEventListener(
    'close',
    () => {
      stop()
      document.removeEventListener('visibilitychange', hide)
    },
    { once: true },
  )
}
