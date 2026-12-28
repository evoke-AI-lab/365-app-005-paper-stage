import { $, icon, tell } from '../dom.js'
import { mapPoint } from '../local-studio.js'
import { pathRule } from '../trail.js'
import { button, drag, relabel } from './ui.js'
import { blockStart, inBlock } from './blocks.js'
import {
  BLOCK,
  active,
  canOverlay,
  current,
  clamp,
  hasTime,
  isScene,
  length,
  pose,
  sec,
  timeLabel,
} from './model.js'
import { dims, hit, movieRenderer, screenPose } from './renderer.js'
import { audioContext, schedule, tracks } from './media.js'

export function stage(s, host) {
  host.innerHTML =
    '<div class="mvBack"><div class="mvPage"><canvas class="mvCanvas" tabindex="0" width="1280" height="720" aria-label="影片預覽，拖動角色可移動位置"></canvas>' +
    '<canvas class="mvGuide" width="1280" height="720" aria-hidden="true"></canvas><div class="mvSelection" hidden><i></i><i></i><i></i><button aria-label="拖動改變大小" title="拖動改變大小" class="mvGrip" data-grip="size">' +
    icon('MoveDiagonal', 15) +
    '</button>' +
    '<button aria-label="拖動旋轉" title="拖動旋轉" class="mvGrip" data-grip="turn">' +
    icon('RotateCw', 16) +
    '</button></div></div>' +
    '<div class="mvFirstScene" hidden><strong>第一幕在哪裏？</strong><div>' +
    button('showSets', '選場景', 'Image', 'mvAccent') +
    button('draw', '畫角色', 'PencilLine', 'mvSoft') +
    button('import', '匯入', 'Upload', 'mvSoft') +
    '</div></div>' +
    '<div class="mvDrawingHint" hidden>' +
    icon('PenLine') +
    '畫一條路線，放手試看。' +
    button('cancelPath', '取消', 'X', 'mvIcon') +
    '</div></div>' +
    '<div class="mvPlayer">' +
    button('start', '從頭播放', 'Rewind', 'mvIcon') +
    button('play', '播放', 'Play', 'mvIcon mvMainPlay') +
    '<output class="mvTime"><b>00:00.0</b><span> / </span><span>00:12.0</span></output>' +
    '<input class="mvSlider" type="range" min="0" max="12" step=".01" value="0" aria-label="播放位置">' +
    button('sound', '預覽靜音', 'Volume2', 'mvIcon') +
    button('big', '放大預覽', 'Expand', 'mvIcon') +
    '</div>'
  const canvas = $('.mvCanvas', host),
    guide = $('.mvGuide', host),
    g = guide.getContext('2d')
  const page = $('.mvPage', host),
    box = $('.mvSelection', host),
    hint = $('.mvDrawingHint', host)
  const range = $('.mvSlider', host),
    play = $('[data-m=play]', host),
    mute = $('[data-m=sound]', host)
  const first = $('.mvFirstScene', host)
  const render = movieRenderer(s.media)
  let run = 0,
    frame = 0,
    halt,
    quiet = false,
    liveGain = null,
    paintId = 0,
    gesturing = false,
    paused = null,
    playingRange = null

  // Keep editing in the shot the child sees after scrubbing or playback.
  function followShot() {
    if (!s.p.easy || !length(s.p)) return
    const t = blockStart(s.p, s.time)
    const c = s.selected()
    if (c?.start === t) return
    s.inspector.finishEdit()
    s.id = (inBlock(s.p, c?.row, t) || inBlock(s.p, 'scene', t)).id
    s.refresh()
    s.timeline.reveal(s.id)
  }
  function clock() {
    const duration = length(s.p)
    const i = duration ? 1 + blockStart(s.p, s.time) / BLOCK : 0
    $('.mvTime b', host).textContent = s.p.easy ? (i ? '第 ' + i + ' 格' : '0 格') : timeLabel(s.time)
    $('.mvTime span', host).textContent = s.p.easy ? ' · ' : ' / '
    $('.mvTime span:last-child', host).textContent = s.p.easy ? '共 ' + duration + ' 秒' : timeLabel(duration)
    if (s.p.easy) range.setAttribute('aria-valuetext', '第 ' + i + ' 格，共 ' + duration / BLOCK + ' 格')
    else range.removeAttribute('aria-valuetext')
    range.max = duration || 1
    range.value = s.time
    range.disabled = !duration
    first.hidden = !!duration || s.big
    range.style.setProperty('--progress', (s.time / (duration || 1)) * 100 + '%')
    s.timeline?.clock(s.playing)
  }
  function trail(path) {
    if (path.length < 2) return
    g.save()
    g.shadowBlur = 6
    g.shadowColor = '#142039'
    g.lineWidth = 6
    g.lineCap = 'round'
    g.strokeStyle = '#ffdc7a'
    g.setLineDash([8, 15])
    g.beginPath()
    path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.stroke()
    g.setLineDash([])
    for (const [x, y] of [path[0], path.at(-1)]) {
      g.beginPath()
      g.arc(x, y, 10, 0, 2 * Math.PI)
      g.fillStyle = '#fff4bd'
      g.fill()
    }
    g.restore()
  }
  function selectOutline() {
    const c = s.selected(),
      t = current(s.p, s.time)
    hint.hidden = !s.path
    page.classList.toggle('tracing', !!s.path)
    box.hidden = true
    g.clearRect(0, 0, 1280, 720)
    const present = canOverlay(c) && !s.playing && !s.locked && active(s.p, t).includes(c) && !s.big
    if (!present) return
    const p = screenPose(c, t)
    if (s.path || p.z < 0.03) return
    const [w, h] = dims(c, s.media)
    box.style.left = p.x / 12.8 + '%'
    box.style.top = p.y / 7.2 + '%'
    box.style.width = (w * p.z) / 12.8 + '%'
    box.style.height = (h * p.z) / 7.2 + '%'
    box.style.transform = 'translate(-50%,-50%) rotate(' + p.rot + 'deg)'
    box.hidden = false
    if (c.motion === 'path' && !gesturing) trail(c.path.map(([x, y]) => [x + c.x, y + c.y]))
  }
  function paint() {
    if (!s.active || !s.ready || s.locked) return
    s.media.sync(s.p, s.time, s.playing)
    render(canvas, s.p, s.time)
    selectOutline()
    clock()
  }
  function queue() {
    if (!paintId && !s.playing)
      paintId = requestAnimationFrame(() => {
        paintId = 0
        if (!gesturing) paint()
      })
  }
  function stop() {
    run++
    cancelAnimationFrame(frame)
    halt?.()
    halt = null
    liveGain?.disconnect()
    liveGain = null
    s.media.stopVideos()
    s.stopAudition?.()
    if (!s.playing) return
    s.playing = false
    relabel(play, '播放', 'Play')
    s.host.classList.remove('mvPlaying')
    followShot()
    paint()
  }
  function toggle() {
    if (s.playing) {
      const resume = { ...playingRange, from: s.time }
      stop()
      paused = resume
    } else if (s.p.easy && paused) {
      playFrom(paused.from, paused.to, paused.returnTo)
    } else playFrom()
  }
  async function playFrom(from = s.p.easy ? 0 : s.time, to = length(s.p), returnTo = null) {
    if (!s.ready || s.locked || gesturing) return
    stop()
    if (!length(s.p)) return tell('請先加入一個場景或角色。')
    if (from >= to - 0.005) from = 0
    const token = ++run
    paused = null
    playingRange = { to, returnTo }
    s.time = from
    s.path = false
    s.playing = true
    s.host.classList.add('mvPlaying')
    relabel(play, '暫停', 'Pause')
    // Show the requested start while the first audio buffers are decoding.
    clock()
    try {
      const ac = audioContext()
      if (ac.state !== 'running') await ac.resume()
      const [list] = await Promise.all([tracks(s.p, s.media, from, to), s.media.seek(s.p, from)])
      if (token !== run) return
      liveGain = ac.createGain()
      liveGain.gain.value = quiet ? 0 : 1
      liveGain.connect(ac.destination)
      const start = ac.currentTime + 0.035
      halt = schedule(ac, liveGain, list, start, from, to)
      function loop() {
        if (token !== run) return
        s.time = clamp(from + ac.currentTime - start, from, to)
        if (s.time >= to) {
          if (returnTo !== null) s.time = returnTo
          stop()
          return
        }
        paint()
        frame = requestAnimationFrame(loop)
      }
      loop()
    } catch (err) {
      if (token !== run) return
      stop()
      tell('未能播放。請檢查片段和聲音，再試一次。')
    }
  }
  function seek(t) {
    if (s.locked) return
    stop()
    s.time = sec(clamp(t, 0, length(s.p)))
    s.path = false
    followShot()
    paused = { from: s.time }
    paint()
  }
  function toggleMute() {
    quiet = !quiet
    if (liveGain) liveGain.gain.value = quiet ? 0 : 1
    mute.setAttribute('aria-pressed', quiet)
    relabel(mute, quiet ? '開啟預覽聲音' : '預覽靜音', quiet ? 'VolumeX' : 'Volume2')
    tell(quiet ? '預覽已靜音。匯出的影片仍會有聲音。' : '已開啟預覽聲音。')
  }
  function recordPath(e) {
    const c = s.selected()
    if (!canOverlay(c)) return
    const original = s.time
    const pts = []
    function next(q) {
      const [x, y] = mapPoint(q, canvas)
      const a = clamp(x, 20, 1260),
        b = clamp(y, 20, 700)
      const last = pts.at(-1)
      if (!last || (Math.hypot(last[0] - a, last[1] - b) > 2 && pts.length < 2400))
        pts.push([a, b, q.timeStamp])
      g.clearRect(0, 0, 1280, 720)
      trail(pts)
    }
    next(e)
    gesturing = true
    drag(
      e,
      next,
      (q, done) => {
        gesturing = false
        if (!done) return paint()
        next(q)
        if (pts.length === 1) {
          const p = pose(c, s.time)
          pts.unshift([p.x, p.y, pts[0][2] - 250])
        }
        s.path = false
        const path = pathRule(pts)
        s.commit(() => {
          c.motion = 'path'
          c.x = 640
          c.y = 360
          if (!hasTime(c)) {
            c.cut = 0
            c.span = c.len
          }
          c.path = Array.from({ length: 97 }, (_, i) => {
            const [x, y] = path(i / 96)
            return [Math.round(x - 640), Math.round(y - 360)]
          })
          s.time = c.start
        })
        playFrom(c.start, c.start + c.len, clamp(original, c.start, c.start + c.len - 0.01))
      },
      page,
    )
  }
  page.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || !s.ready || s.locked) return
    if (s.playing || s.big) {
      toggle()
      return
    }
    e.preventDefault()
    stop()
    if (s.path) return recordPath(e)
    const t = current(s.p, s.time)
    const [x, y] = mapPoint(e, canvas)
    const list = active(s.p, t)
    const handle = e.target.closest('[data-grip]')?.dataset.grip
    // A selected puppet gets a small move target even when it is behind a
    // larger character. Elsewhere use the actual stacking order.
    const chosen = s.selected()
    const center = canOverlay(chosen) && list.includes(chosen) && screenPose(chosen, t)
    const moveSelected = center && Math.hypot(x - center.x, y - center.y) * canvas.clientWidth / 1280 <= 18
    const c = handle || moveSelected ? chosen : list.find((b) => canOverlay(b) && hit(b, t, x, y, s.media))
    if (!c) {
      const bg = list.find(isScene)
      return s.select(bg?.id || '', t, false)
    }
    s.select(c.id, t, false)
    const start = screenPose(c, t),
      raw = pose(c, t),
      original = { x: c.x, y: c.y, z: c.z, rot: c.rot },
      snapshot = s.snapshot()
    const radius = Math.max(1, Math.hypot(y - start.y, x - start.x)),
      angle = Math.atan2(y - start.y, x - start.x)
    let moved = false
    gesturing = true
    function motion(q) {
      const [a, b] = mapPoint(q, canvas)
      if (!moved && Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 3) return
      moved = true
      if (handle === 'size')
        c.z = clamp(
          Math.round(((original.z * Math.hypot(b - start.y, a - start.x)) / radius) * 100) / 100,
          0.13,
          3,
        )
      else if (handle === 'turn') {
        const rotation = original.rot + ((Math.atan2(b - start.y, a - start.x) - angle) * 180) / Math.PI
        c.rot = Math.round(((((rotation + 540) % 360) + 360) % 360) - 180)
      } else {
        c.x = Math.round(original.x - raw.x + clamp(start.x + a - x, 30, 1250))
        c.y = Math.round(original.y - raw.y + clamp(start.y + b - y, 30, 690))
      }
      if (!paintId)
        paintId = requestAnimationFrame(() => {
          paintId = 0
          paint()
        })
    }
    drag(
      e,
      motion,
      (q, done) => {
        gesturing = false
        if (!done) Object.assign(c, original)
        if (moved && done) s.remember(snapshot)
        if (moved) s.refresh()
        else if (!handle && s.compact()) s.openPane('edit')
      },
      page,
    )
  })
  page.ondblclick = () => {
    if (!s.playing && !s.big && s.selected()?.kind === 'text') s.editText()
  }
  range.addEventListener('input', () => seek(+range.value))
  function dropPoint(e) {
    const [x, y] = mapPoint(e, canvas)
    if (!(x >= 0 && x <= canvas.width && y >= 0 && y <= canvas.height)) return null
    return { x: Math.round(x), y: Math.round(y), over: true }
  }
  return {
    paint,
    clock,
    queue,
    stop,
    seek,
    playFrom,
    toggle,
    resetPause: () => {
      paused = null
    },
    render,
    canvas,
    toggleMute,
    dropPoint,
  }
}
