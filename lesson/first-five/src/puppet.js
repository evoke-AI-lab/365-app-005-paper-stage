import { keeps, keptChanged } from '../../kept.mjs'
import {
  frame,
  $,
  $$,
  btn,
  ic,
  onActions,
  tips,
  dialog,
  say,
  point,
  clamp,
  touch,
  confirmAction,
  mayLeave,
  saveWork,
  openWork,
  ensure,
  esc,
  download,
  canvas,
  asBlob,
  dated,
  pick,
  shortcuts,
  fault,
  printHTML,
  worksheetHead,
  worksheetName,
} from './ui.js'
import {
  demo,
  makePose,
  pickup,
  frameAt,
  movePose,
  startTake,
  validFilm,
  lengthOf,
  locate,
  continuation,
  resize,
  changeActor,
} from './timeline.js'
import { loadStage, restorePuppets, prepActors, getActor, hitPose, jointAngle, renderStage as studioRender, sets, labels } from './stage.js'
import { speech, prepareAudio, playingAudio, recorder, audioContext, waveform } from './sound.js'
import { storyPrompt, storyLines, themes } from './story.js'
import { cutout, importDrawing, blankDrawing } from './cutout.js'
import { showLimit } from './puppet-fields.js'
// icons: Move3d Scissors Eraser Camera UserRoundPlus Mic MicOff AudioLines Volume2 Video Film Captions Square Circle Dot Clapperboard Images RotateCw FlipHorizontal2 GripHorizontal Sparkles Paintbrush Music2 ArrowUp ArrowDown CirclePlus UserRound CheckCircle2 Ellipsis PencilLine
const instructions = tips([
  [
    '選一幕，直接拖動紙偶',
    '拖動身體可移位，拉動黃點可轉動關節。移動時間線後再拖動紙偶，系統會自動補上兩個姿勢之間的動作。可用多隻手指分別操控。',
  ],
  [
    '把自己的畫搬上舞台',
    '選「加紙偶」，再拍照、選圖或即場繪畫。選「換全片」可用自己的畫演出電車故事。先圈出要活動的部分，再點選轉軸。最多四個角色同台演出。',
  ],
  [
    '分別錄製動作和對白',
    '按「錄動作」後拖動角色。只有移動過的角色會重新錄製。錄製對白只會更換本幕的聲音。按「復原」可回到上一步。',
  ],
  [
    '拍續集',
    '選「加一幕」可延續上一幕的最後姿勢。工作檔包含從原畫剪出的圖案、聲音和字幕。另存前請先徵得同意，並確認分享範圍。',
  ],
  ['交片', '按「匯出」，再選影片或劇照。請先在播放器檢查畫面和聲音。錄製期間請勿切換分頁。'],
])
frame({
  tools:
    btn('undo', '復原', 'Undo2', 'sq flat', 'disabled') +
    btn('redo', '重做上一步', 'Redo2', 'sq flat', 'disabled') +
    btn('addActor', '加紙偶', 'UserRoundPlus', 'collapse') +
    btn('export', '匯出', 'Download', 'primary collapse'),
  instructions,
  more:
    btn('save', '儲存故事工作檔', 'FileDown') +
    btn('load', '開啟故事工作檔', 'FolderOpen') +
    btn('storyboard', '列印分鏡紙', 'Printer') +
    btn('empty', '新故事', 'FilePlus2') +
    btn('again', '重開電車故事', 'RefreshCcw') +
    '<div class="rule"></div>' +
    btn('script', '三句故事靈感', 'Sparkles') +
    btn('library', '整理角色庫', 'Trash2'),
  body: `<div class="frame puppetdesk">
 <div class="spread storyhead"><div class="line"><h2 id="sceneName">電車夜遊</h2><span id="take" class="pill"></span></div>
 <div class="line">${btn('screen', '全幕預覽', 'Expand', 'sq flat')}${btn('watch', '播放全片', 'Play', 'tint')}</div></div>
 <div class="stagegrid"><div class="playarea">
 <div class="proscenium"><canvas id="stage" width="1280" height="720" aria-label="操偶舞台，拖動身體或者關節" tabindex="0"></canvas><div id="recordBadge" role="timer" hidden></div>
 <button id="stopper" data-do="stop" aria-describedby="recordBadge" hidden>${ic('Square', 16)} <span>停止</span></button></div>
 <div class="transport"><div class="line">${btn('one', '播放本幕', 'Play', 'sq flat')}<span id="clock"></span><input aria-label="時間線" id="clockRange" type="range" min="0" max="4" value="2" step=".01"><span id="endTime">4s</span></div><p class="tapHint">拖動身體可移位，拉動黃點可轉動關節。</p>
 <div class="stagehint">${ic('Move3d', 17)}<span>拖動身體可移位，拉動黃點可轉動關節。</span></div></div></div>
 <aside class="panel direction">
 <div class="spread"><h3>這一幕</h3><button data-do="timing" class="flat slim" id="duration"></button></div>
 <div class="locations">${Object.entries(sets)
   .map(
     ([k, url]) =>
       `<button data-do="place" aria-label="${labels[k]}" data-place="${k}"><img alt="" src="${url}"><span>${labels[k]}</span></button>`,
   )
   .join('')}</div>
 <div class="actorbox"><button type="button" class="actorchoice" data-do="cast"><canvas id="portrait" width="100" height="74"></canvas><span id="actorname"></span>${ic('ChevronDown', 16)}</button>${btn('edit', '調整紙偶', 'Settings2', 'sq')}</div>
 ${btn('action', '錄動作', 'Video', 'wide tint')}
 <div class="rule"></div><label class="field"><span class="pFieldName">字幕</span><textarea id="line" aria-label="字幕" rows="2" maxlength="30" placeholder="輸入一句對白…"></textarea></label>
 <div class="voicebar"><canvas id="wave" width="260" height="55" hidden></canvas><span id="voiceinfo"></span>${btn('voiceOptions', '聲音選項', 'MoreHorizontal', 'sq flat')}</div>
 <button class="wide primary" data-do="voice" id="recordVoice"></button>
 </aside>
 <section class="panel timeline"><div class="spread"><div class="line"><h3>分鏡</h3><small id="running"></small></div>${btn('sceneActions', '編排分鏡', 'Settings2', 'flat slim')}</div>
 <div id="reel"></div></section>
 </div></div>`,
})
let projection = null
function renderStage(c, s, p, active = -1, grip = 1, caption = true, time = 0) {
  if (projection) return projection.paint(c, s, p, active, grip, caption, time)
  return studioRender(c, s, p, active, grip, caption)
}
const lineLimit = showLimit($('#line'), 'stageLineLimit')
const canvasEl = $('#stage'),
  g = canvasEl.getContext('2d')
let film = demo(),
  index = 0,
  t = 2,
  who = 0,
  poses = [],
  past = [],
  future = [],
  ready = false
let busy = '',
  stopNow = null,
  focus = false,
  dragBefore,
  live = null,
  dirtyMotion = false
const active = new Map(),
  shot = () => film.shots[index],
  tracks = () => shot().tracks
const safeLabel = (a) =>
  a === 'fish' ? '金魚' : a === 'robot' ? '機械人' : '紙偶 ' + (film.actors.findIndex((b) => b.id === a) + 1)
const snapshot = () => ({ film: structuredClone(film), index, t, who, tokens: projection?.identities(film) })
// A caption can commit on blur without rebuilding the stage. Publish both
// stack states at the point they change, independently of a repaint.
function syncHistory() {
  $('[data-do=undo]').disabled = !past.length
  $('[data-do=redo]').disabled = !future.length
}
function commit(s) {
  if (s) {
    past.push(s)
    if (past.length > 18) past.shift()
    future = []
    syncHistory()
    touch()
  }
}
function transact(fn) {
  const s = snapshot()
  fn()
  commit(s)
  refresh()
}
async function undo(redo = false) {
  const a = redo ? future : past,
    b = redo ? past : future
  if (!a.length) {
    say(redo ? '暫無可重做的修改。' : '暫無可復原的修改。')
    return
  }
  b.push(snapshot())
  const q = a.pop()
  syncHistory()
  ;({ film, t, index, who } = q)
  if (q.tokens) projection?.restore(film, q.tokens)
  await prepActors(film.actors)
  touch()
  refresh()
}
const viewGrip = () => clamp(690 / Math.max(1, canvasEl.clientWidth), 0.9, 1.9)
function render() {
  if (!ready) return
  renderStage(canvasEl, shot(), poses, focus || (busy && busy !== 'action') ? -1 : who, viewGrip(), true, t)
  $('#clockRange').value = t
  $('#clock').textContent = t.toFixed(1) + 's'
}
function thumbActor(el, id) {
  const f = getActor(id),
    r = el.getContext('2d')
  r.clearRect(0, 0, el.width, el.height)
  const s = 0.87 * Math.min(el.width / f.body.width, el.height / f.body.height)
  for (const layer of [f.body, ...f.pieces.map((q) => q.layer)]) {
    const w = s * layer.width,
      h = s * layer.height
    r.drawImage(layer, (el.width - w) / 2, (el.height - h) / 2, w, h)
  }
}
function paintWho() {
  const id = tracks()[who].actor
  thumbActor($('#portrait'), id)
  $('#actorname').textContent =
    safeLabel(id) + (tracks().length > 1 ? ' · ' + (who + 1) + '/' + tracks().length : '')
}
function paintReel() {
  $$('#reel .clip canvas').forEach((c, i) => {
    const s = film.shots[i]
    if (s) renderStage(c, s, pickup(s, s.duration * 0.5), -1, 1, false, s.duration * 0.5)
  })
}
function renderReel() {
  const r = $('#reel')
  r.innerHTML =
    film.shots
      .map(
        (s, i) =>
          `<button type="button" data-do="scene" aria-description="第 ${i + 1} 幕，${s.duration} 秒${s.audio ? '，有錄音' : ''}" data-shot="${i}" class="clip" aria-pressed="${i === index}"><canvas width="300" height="169" aria-hidden="true"></canvas><i>${i + 1}</i><div><span>${s.audio ? ic('AudioLines', 15) : ic('Captions', 15)}${s.duration}s</span><span>${esc(s.line || labels[s.bg])}</span></div></button>`,
      )
      .join('') + btn('newScene', '加一幕', 'Plus', 'newclip', film.shots.length >= 16 ? 'disabled' : '')
  paintReel()
  const a = $('[data-shot="' + index + '"]', r)
  if (a.offsetLeft + a.offsetWidth > r.scrollLeft + r.clientWidth || a.offsetLeft < r.scrollLeft)
    r.scrollLeft = a.offsetLeft - 5
  $('#running').textContent = film.shots.length + ' 幕 · ' + lengthOf(film.shots) + ' 秒'
}
function refresh() {
  if (!ready) return
  const s = shot()
  who = clamp(who, 0, s.tracks.length - 1)
  t = clamp(t, 0, s.duration)
  poses = pickup(s, t)
  $('#sceneName').textContent = labels[s.bg]
  $('#take').textContent = '第 ' + (index + 1) + ' 幕'
  $('#line').value = s.line
  lineLimit()
  $('#clockRange').max = s.duration
  $('#endTime').textContent = s.duration + 's'
  $('#duration').innerHTML = ic('Film', 16) + s.duration + ' 秒' + ic('ChevronDown', 14)
  $('#recordVoice').innerHTML = ic('Mic') + (s.audio ? '重錄這句' : '錄對白')
  $('#wave').hidden = !s.audio
  $('#voiceinfo').textContent = s.audio ? '已配音' : '未有錄音'
  if (s.audio) {
    const c = $('#wave')
    c.getContext('2d').clearRect(0, 0, c.width, c.height)
    waveform(c.getContext('2d'), s.audio)
  }
  $$('.locations button').forEach((b) => b.setAttribute('aria-pressed', String(s.bg === b.dataset.place)))
  paintWho()
  render()
  renderReel()
  projection?.refresh()
}
function switchShot(i, time = 0) {
  index = i
  who = 0
  t = time
  refresh()
}
function animateAngle(before, next) {
  let d = next - before
  return before + Math.atan2(Math.sin(d), Math.cos(d))
}
function pointerStart(e) {
  if (!ready || focus || (busy && busy !== 'action') || e.button !== 0) return
  const { x, y } = point(e, canvasEl)
  for (let i = tracks().length - 1; i >= 0; i--) {
    const k = hitPose(tracks()[i].actor, poses[i], x, y, 23 * viewGrip())
    if (k === null) continue
    if (!active.size) dragBefore = snapshot()
    const p = poses[i]
    who = i
    active.set(e.pointerId, { i, k, dx: p.x - x, dy: p.y - y })
    canvasEl.setPointerCapture(e.pointerId)
    paintWho()
    render()
    break
  }
}
function pointerMove(e) {
  const a = active.get(e.pointerId)
  if (!a) return
  const { i, k, dx, dy } = a,
    { x, y } = point(e, canvasEl)
  const p = poses[i]
  if (k === -1) {
    p.x = clamp(x + dx, 30, 1250)
    p.y = clamp(y + dy, 25, 695)
  } else {
    const ang = jointAngle(tracks()[i].actor, p, k, x, y)
    p.angles[k] = clamp(animateAngle(p.angles[k], ang), -6.28, 6.28)
  }
  if (live) live.moved.add(i)
  else {
    if (!projection?.edit(tracks()[i], dragBefore.film.shots[index].tracks[i], t, p, shot().duration))
      movePose(tracks()[i], t, p)
    dirtyMotion = true
  }
  render()
}
function release(e) {
  if (!active.delete(e.pointerId)) return
  if (!active.size && dirtyMotion) {
    dirtyMotion = false
    commit(dragBefore)
    refresh()
  }
}
canvasEl.onpointerdown = pointerStart
canvasEl.onpointermove = pointerMove
canvasEl.onpointerup = canvasEl.onpointercancel = canvasEl.onlostpointercapture = release
canvasEl.onkeydown = (e) => {
  if (!ready || busy || focus) return
  const a = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowDown: [0, 10], ArrowUp: [0, -10] }[e.key]
  if (!a) return
  e.preventDefault()
  const p = poses[who]
  transact(() => {
    p.x = clamp(p.x + a[0], 0, 1280)
    p.y = clamp(p.y + a[1], 0, 720)
    if (!projection?.edit(tracks()[who], structuredClone(tracks()[who]), t, p, shot().duration))
      movePose(tracks()[who], t, p)
  })
}
$('#clockRange').oninput = (e) => {
  t = +e.target.value
  poses = pickup(shot(), t)
  render()
}
let captionStart
$('#line').onfocus = () => (captionStart = snapshot())
$('#line').oninput = (e) => {
  shot().line = e.target.value.replace(/[\r\n]+/g, ' ')
  touch()
  render()
}
$('#line').onblur = () => {
  if (captionStart && captionStart.film.shots[captionStart.index].line !== shot().line) {
    commit(captionStart)
    renderReel()
  }
  captionStart = null
}
let returnAfterTake
function working(kind, label, stop) {
  const taking = kind === 'permission' || kind === 'mic' || kind === 'action'
  if (taking && !busy) returnAfterTake = kind === 'action' ? $('[data-do=action]') : $('#recordVoice')
  busy = kind
  const lock = !!kind
  for (const el of $$('.mast,.storyhead,.direction,.timeline,.transport')) el.inert = lock
  const badge = $('#recordBadge')
  badge.hidden = !lock
  badge.textContent = label
  const stopper = $('#stopper')
  stopper.hidden = !lock
  $('span', stopper).textContent = kind === 'export' || kind === 'permission' ? '取消' : '停止'
  stopNow = stop || null
  document.body.classList.toggle('shooting', lock)
  document.body.classList.toggle('taking', taking)
  if (taking) stopper.focus({ preventScroll: true })
  else if (returnAfterTake) {
    returnAfterTake.focus({ preventScroll: true })
    returnAfterTake = null
  }
}
function off() {
  active.clear()
  live = null
  working('', '')
  refresh()
}
function timer(total, callback, mode, tag) {
  return new Promise((resolve, reject) => {
    let raf,
      done = false,
      first = performance.now()
    const stop = (manual = true) => {
      if (done) return
      done = true
      cancelAnimationFrame(raf)
      resolve(manual)
    }
    working(mode, tag, stop)
    function tick(stamp) {
      if (done) return
      try {
        const time = clamp((stamp - first) / 1000, 0, total)
        callback(time)
        $('#recordBadge').textContent = tag + '　' + time.toFixed(1) + ' / ' + total + 's'
        if (time >= total) stop(false)
        else raf = requestAnimationFrame(tick)
      } catch (e) {
        done = true
        reject(e)
      }
    }
    tick(first)
  })
}
// Returning to the editor must not rebuild form controls, blur a live
// caption, change the playhead or add an undo entry.
let paintOnReturn = 0
function resumeStage() {
  if (paintOnReturn || document.hidden || !ready) return
  paintOnReturn = requestAnimationFrame(() => {
    paintOnReturn = 0
    if (document.hidden || busy || live) return
    restorePuppets()
    if (!document.body.classList.contains('mvEdit')) {
      render()
      paintWho()
      paintReel()
    }
    projection?.resume?.()
  })
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopNow?.(true)
  else resumeStage()
})
window.addEventListener('pageshow', e => { if (e.persisted) resumeStage() })
canvasEl.addEventListener('contextrestored', resumeStage)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (stopNow) stopNow(true)
    else if (focus) expand()
  }
})
function expand() {
  focus = !focus
  document.body.classList.toggle('cinema', focus)
  $('#screenExit').hidden = !focus
  render()
}
$('.proscenium').insertAdjacentHTML(
  'beforeend',
  `<button class="sq" aria-label="離開全幕" data-do="screen" id="screenExit" hidden>${ic('Shrink')}</button>`,
)
async function playback(all, output = false) {
  if (busy) return
  const saved = t,
    selected = who
  const shots = all ? film.shots : [shot()]
  let endSound, finish, stream, out, silence
  const video = output ? canvas(1280, 720) : canvasEl
  try {
    working('loading', '準備中…')
    await prepareAudio(shots)
    if (output) {
      ensure(typeof video.captureStream === 'function', '請用支援影片輸出的瀏覽器。')
      renderStage(video, shots[0], pickup(shots[0], 0))
      stream = video.captureStream(30)
      if (shots.some((s) => s.audio)) {
        out = audioContext().createMediaStreamDestination()
        silence = audioContext().createConstantSource()
        silence.offset.value = 0
        silence.connect(out)
        silence.start()
        for (const tr of out.stream.getAudioTracks()) stream.addTrack(tr)
      }
      finish = recorder(stream, 'video')
    }
    endSound = playingAudio(shots, out)
    const cancelled = await timer(
      lengthOf(shots),
      (p) => {
        const { i, t: pos } = locate(shots, p),
          s = shots[i]
        renderStage(video, s, pickup(s, pos), -1, 1, true, pos)
        if (output) g.drawImage(video, 0, 0)
        $('#clockRange').max = s.duration
        $('#clockRange').value = pos
        $('#clock').textContent = pos.toFixed(1) + 's'
        $('#endTime').textContent = s.duration + 's'
        const k = all ? i : index
        if (!$('.clip[aria-current=true]') || $('.clip[aria-current=true]').dataset.shot !== String(k))
          $$('.clip').forEach((el, j) => el.setAttribute('aria-current', String(j === k)))
      },
      output ? 'export' : 'watch',
      output ? '匯出中' : '播放中',
    )
    if (output) {
      const data = await finish()
      finish = null
      if (!cancelled) {
        ensure(data.size > 750, '本次未能錄到影片。請試用更新版瀏覽器。')
        download('紙偶故事-' + (all ? '全片' : '第' + (index + 1) + '幕') + '-' + dated() + (data.type.includes('mp4') ? '.mp4' : '.webm'), data)
        say('影片已製作。請在下載項目中開檔，核對畫面和聲音。')
      } else say('已取消匯出。')
    }
  } finally {
    if (finish) finish().catch(() => {})
    endSound?.()
    silence?.stop()
    silence?.disconnect()
    stream?.getTracks().forEach((t) => t.stop())
    out?.disconnect()
    t = saved
    who = selected
    off()
  }
}
async function action() {
  if (busy || active.size) return
  const start = snapshot(),
    s = shot(),
    moved = new Set(),
    initial = structuredClone(poses)
  const frames = tracks().map((tr, i) => [{ ...initial[i], at: 0 }])
  let last = -1
  live = { moved }
  try {
    await timer(
      s.duration,
      (time) => {
        t = time
        if (t - last >= 1 / 24 || time === s.duration) {
          last = t
          poses.forEach((p, i) => {
            if (i !== start.who && !moved.has(i) && !Array.from(active.values()).some((a) => a.i === i))
              poses[i] = frameAt(s.tracks[i], t)
            if (t > 0) frames[i].push({ ...structuredClone(poses[i]), at: t })
          })
        }
        render()
      },
      'action',
      '錄動作',
    )
    if (moved.size) {
      for (const i of moved) s.tracks[i].frames = frames[i]
      commit(start)
      say('已更新本幕動作，對白不變。')
    } else say('未有移動紙偶，保留原來動作。')
  } finally {
    t = 0
    off()
  }
}
async function voice() {
  let stream, stop
  if (busy) return
  const start = t
  try {
    ensure(navigator.mediaDevices?.getUserMedia, '請在本機網址或 HTTPS 啟用麥克風，也可從「聲音選項」匯入錄音。')
    audioContext()
    let cancel = false
    working('permission', '等待啟用麥克風', () => {
      cancel = true
      say('請在瀏覽器取消麥克風權限要求。')
    })
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true }, video: false })
    if (cancel) return
    stop = recorder(stream, 'audio')
    await timer(
      shot().duration,
      (time) => {
        t = time
        poses = pickup(shot(), t)
        render()
      },
      'mic',
      '錄對白',
    )
    const data = await stop()
    stop = null
    stream.getTracks().forEach((q) => q.stop())
    const wav = await speech(data, shot().duration)
    transact(() => (shot().audio = wav))
    say('本幕對白已更新。請按播放鍵重聽。')
  } catch (err) {
    say(err.userMsg || '未能錄音，請核對麥克風權限，或者從「聲音選項」加入錄音。', 5000)
  } finally {
    if (stop) stop().catch(() => {})
    stream?.getTracks().forEach((q) => q.stop())
    t = start
    off()
  }
}
function menu(title, rows) {
  const d = dialog(
    title,
    `<div class="menu-list">${rows.map(([label, ic, fn, disabled], i) => btn('pick-' + i, label, ic, '', disabled ? 'disabled' : '')).join('')}</div>`,
    { cls: 'narrow' },
  )
  $$('[data-do^="pick-"]', d).forEach(
    (b, i) =>
      (b.onclick = async () => {
        d.close()
        try {
          await rows[i][2]()
        } catch (err) {
          fault(err)
        }
      }),
  )
}
function voiceOptions() {
  menu('本幕聲音', [
    [
      '匯入錄音，超時會截短',
      'Upload',
      async () => {
        const f = await pick('audio/*')
        if (!f) return
        const target = shot()
        working('loading', '讀取錄音')
        try {
          const wav = await speech(f, target.duration)
          transact(() => (target.audio = wav))
          say('已加入錄音。')
        } finally {
          off()
        }
      },
    ],
    ['重錄這句', 'Mic', voice],
    ['刪除本幕錄音', 'Trash2', () => transact(() => (shot().audio = '')), !shot().audio],
  ])
}
function timing() {
  const d = dialog(
    '這一幕有多長？',
    `<div class="wrap">${[2, 3, 4, 5, 6, 8, 10, 12].map((z) => btn('sec', z + ' 秒', '', z === shot().duration ? 'active' : '', `data-sec="${z}"`)).join('')}</div><p class="subtitle">調整時間會等比例拉長或縮短動作。錄音維持原速，超出部分不會播放。</p>`,
    { cls: 'narrow' },
  )
  $$('[data-sec]', d).forEach(
    (b) =>
      (b.onclick = () => {
        d.close()
        transact(() => {
          resize(shot(), +b.dataset.sec)
          t = 0
        })
      }),
  )
}
function insert(s, pos = index + 1) {
  ensure(film.shots.length < 16, '一個故事最多 16 幕。')
  transact(() => {
    film.shots.splice(pos, 0, s)
    index = pos
    who = 0
    t = 0
  })
}
function order() {
  const move = (delta) =>
    transact(() => {
      const q = film.shots.splice(index, 1)[0]
      index += delta
      film.shots.splice(index, 0, q)
    })
  menu('編排第 ' + (index + 1) + ' 幕', [
    ['加一幕，保留最後姿勢', 'Plus', () => insert(continuation(shot())), film.shots.length >= 16],
    ['複製這一幕', 'Copy', () => insert(structuredClone(shot())), film.shots.length >= 16],
    ['向前移', 'ArrowLeft', () => move(-1), index === 0],
    ['向後移', 'ArrowRight', () => move(1), index === film.shots.length - 1],
    [
      '刪除這一幕',
      'Trash2',
      async () => {
        if (await confirmAction('刪除這一幕？', '本幕的動作、對白和錄音都會移除。', '刪除', true))
          transact(() => {
            film.shots.splice(index, 1)
            index = Math.min(index, film.shots.length - 1)
            t = 0
            who = 0
          })
      },
      film.shots.length < 2,
    ],
  ])
}
function add(id) {
  ensure(tracks().length < 4, '一幕最多四個角色，請先移除一個。')
  const n = tracks().length
  const p = makePose([590, 920, 280, 690][n], n ? 393 : 320, n ? 0.67 : 0.93, getActor(id).pieces.length)
  if (n === 1) p.flip = -1
  tracks().push(startTake(id, p))
  who = n
}
function castInto(id, target) {
  if (target === 'add') add(id)
  else changeActor(film, index, who, id, getActor(id).pieces.length, target === 'all')
}
async function fromDrawing(actor, target = 'add') {
  ensure(film.actors.length < 12, '角色庫已滿，請先整理角色。')
  await prepActors([...film.actors, actor])
  transact(() => {
    film.actors.push(actor)
    castInto(actor.id, target)
  })
}
function library(usage = 'add') {
  const ids =
    usage === 'cast'
      ? tracks().map((t) => t.actor)
      : usage === 'clear'
        ? film.actors.map((a) => a.id)
        : ['fish', 'robot', ...film.actors.map((a) => a.id)]
  const full = tracks().length >= 4
  const a = usage === 'add'
  let target = full ? 'replace' : 'add'
  const d = dialog(
    a ? '加一隻紙偶' : usage === 'clear' ? '整理角色庫' : '選擇主角',
    `<div class="stack">
 ${
   a
     ? `<div class="segments castModes">${[
         ['add', '加角色'],
         ['replace', '換本幕'],
         ['all', '換全片'],
       ]
         .map(([k, v]) =>
           btn('casting', v, '', '', 'data-cast="' + k + '" ' + (k === 'add' && full ? 'disabled' : '')),
         )
         .join(
           '',
         )}</div><p class="fine" id="castingNote"></p><div class="wrap importbar">${btn('draw', '自己畫', 'Pencil', 'primary fill')}${btn('pic', '匯入畫作', 'Image', 'fill')}${btn('camera', '拍照', 'Camera', 'fill')}</div><p class="fine">只用自己的畫，或已獲授權的圖畫。每幕最多四個角色。</p>`
     : ''
 }
 ${usage === 'clear' ? '<p>移除不用的紙偶可縮小工作檔。請先從各幕移除仍在使用的角色。</p>' : ''}
 <div class="actorgrid">${ids.map((id, i) => `<button data-id="${i}"><canvas width="240" height="160"></canvas><span>${esc(safeLabel(id))}${usage === 'clear' ? ' · 移除' : ''}</span></button>`).join('')}</div>
 ${!ids.length ? '<p>角色庫未有自製紙偶。</p>' : ''}</div>`,
  )
  $$('[data-id]', d).forEach((b, i) => {
    const id = ids[i]
    thumbActor($('canvas', b), id)
    b.disabled = usage === 'clear' && film.shots.some((s) => s.tracks.some((k) => k.actor === id))
    b.onclick = () => {
      d.close()
      if (a) transact(() => castInto(id, target))
      else if (usage === 'clear')
        transact(() => {
          film.actors = film.actors.filter((x) => x.id !== id)
        })
      else {
        who = i
        refresh()
      }
    }
  })
  if (a) {
    function state() {
      $$('[data-cast]', d).forEach((b) => b.setAttribute('aria-pressed', String(target === b.dataset.cast)))
      const name = safeLabel(tracks()[who].actor)
      $('#castingNote', d).textContent =
        target === 'add'
          ? '加入新角色，一起在這一幕演出。'
          : '換走' +
            (target === 'all' ? '全片所有「' + name + '」' : '本幕選取的「' + name + '」') +
            '，沿用移動路線、大小和對白。新關節由你重新操控。'
    }
    state()
    onActions(
      {
        casting: (b) => {
          target = b.dataset.cast
          state()
        },
      },
      d,
    )
    const next = (c, finishDrawing) => cutout(c, (actor) => fromDrawing(actor, target), finishDrawing)
    onActions(
      {
        draw: () => {
          d.close()
          blankDrawing(next)
        },
        pic: () => {
          d.close()
          return importDrawing(next)
        },
        camera: () => {
          d.close()
          return importDrawing(next, true)
        },
      },
      d,
    )
  }
}
function edit() {
  const orig = snapshot(),
    p = poses[who],
    target = tracks()[who]
  const d = dialog(
    '調整紙偶',
    `<div class="stack"><label class="field">大小<input type="range" min="25" max="210" value="${Math.round(p.z * 100)}" id="size"></label>
 <label class="field">角度<input type="range" min="-180" max="180" value="${Math.round((p.rot * 180) / Math.PI)}" id="rotation"></label>
 <div class="line">${btn('flip', '左右反轉', 'FlipHorizontal2', 'fill')}${btn('freeze', '固定這個姿勢', 'Pause', 'fill')}</div><canvas width="512" height="288" class="editview"></canvas>
 <p class="fine">大小和方向會套用至整幕。固定姿勢會取代這個角色在本幕的動作。</p></div>`,
    {
      foot:
        btn('drop', '離開舞台', 'Trash2', 'danger', tracks().length === 1 ? 'disabled' : '') +
        btn('close', '取消') +
        btn('apply', '完成', 'Check', 'primary'),
      cls: 'narrow',
      closed: (v) => {
        if (v !== 'accept') {
          film = orig.film
          refresh()
        }
      },
    },
  )
  const base = orig.film.shots[index].tracks[who].frames
  let mirror = 1,
    freeze = false
  function preview() {
    const k = +$('#size', d).value * 0.01,
      delta = (+$('#rotation', d).value * Math.PI) / 180 - p.rot
    target.frames = (freeze ? [{ ...p, at: 0 }] : base).map((f) => ({
      ...f,
      z: clamp((f.z * k) / p.z, 0.25, 2.2),
      flip: f.flip * mirror,
      rot: clamp(f.rot + delta, -6.28, 6.28),
    }))
    renderStage($('.editview', d), shot(), pickup(shot(), t), who, 1, true, t)
  }
  $$('input', d).forEach((el) => (el.oninput = preview))
  onActions(
    {
      freeze: (b) => {
        freeze = !freeze
        b.setAttribute('aria-pressed', String(freeze))
        preview()
      },
      flip: (b) => {
        mirror *= -1
        b.setAttribute('aria-pressed', String(mirror < 0))
        preview()
      },
      apply: () => {
        d.close('accept')
        commit(orig)
        refresh()
      },
      drop: () => {
        d.close('accept')
        tracks().splice(who, 1)
        who = 0
        commit(orig)
        refresh()
      },
    },
    d,
  )
  preview()
}
function save() {
  ensure(validFilm(film), '故事太複雜，請簡化動作或分成幾個故事再試。')
  ensure(JSON.stringify(film).length < 62000000, '工作檔較大，請先整理角色庫或者分段儲存。')
  saveWork(film)
}
async function replace(next, empty = false) {
  ensure(validFilm(next), '未能讀取這個故事。請選擇從本程式下載的完整工作檔。')
  await prepActors(next.actors)
  putFilm(next, empty, false)
  keptChanged()
}
function putFilm(next, empty, fromStorage) {
  projection?.reset()
  film = next
  past = []
  future = []
  syncHistory()
  touch(fromStorage)
  switchShot(0, empty ? 0 : next.shots[0].duration / 2)
}
keeps('stage', {
  data: () => film,
  read(value) {
    ensure(validFilm(value))
    // Custom actors carry pictures and recorded voices live directly on the shots.
    if (value.actors.length || value.shots.some((shot) => shot.audio)) throw Error('Use a project file for personal media')
    return value
  },
  put(value) {
    // A kept story can only reference the two built-in actors.
    putFilm(value, true, true)
  },
})
async function reset(fresh) {
  if (!(await mayLeave())) return
  const f = demo()
  if (!fresh) projection?.decorate(f)
  if (fresh) {
    f.shots = [
      { bg: 'tram', line: '', audio: '', duration: 5, tracks: [startTake('fish', makePose(600, 256))] },
    ]
  }
  await replace(f, fresh)
}
async function still() {
  const c = canvas(1920, 1080)
  renderStage(c, shot(), poses, -1, 1, true, t)
  download('第' + (index + 1) + '幕.png', projection ? await projection.png(c) : await asBlob(c))
}
function storyboard() {
  const pages = []
  for (let i = 0; i < film.shots.length; i += 3) {
    const items = film.shots.slice(i, i + 3).map((sh, j) => {
      const c = canvas(960, 540)
      renderStage(c, sh, pickup(sh, sh.duration * 0.5), -1, 1, false, sh.duration * 0.5)
      return `<article class="filmCard"><div>
   <h3>第 ${i + j + 1} 幕　${labels[sh.bg]}　·　${sh.duration} 秒</h3>
   <img src="${c.toDataURL('image/jpeg', 0.92)}" alt="分鏡劇照"></div>
   <div><b>對白</b><p>${esc(sh.line) || '　'}</p><b>出場、動作和聲音</b>
   <div class="writeLines"></div><div class="writeLines"></div></div></article>`
    })
    pages.push(`<section class="storyPaper">${worksheetHead('視藝及語文　/　' + (1 + i / 3) + ' · ' + Math.ceil(film.shots.length / 3))}
    <div class="lessonTitle"><h2>我的分鏡紙</h2>${worksheetName}</div>
    <p>故事名 __________________________　共 ${film.shots.length} 幕　 /　 ${lengthOf(film.shots)} 秒</p>
    ${items.join('')}
    <p class="paperNote">排練時，一人操偶，一人讀對白。再交換角色，想想哪一幕需要重拍。</p></section>`)
  }
  printHTML(pages.join(''))
}
function exportMenu() {
  menu('帶走故事', [
    ['匯出全片 · ' + lengthOf(film.shots) + ' 秒', 'Film', () => playback(true, true)],
    ['匯出這一幕', 'Clapperboard', () => playback(false, true)],
    ['下載劇照 PNG', 'Image', still],
    ['另存可修改的工作檔', 'Save', save],
    ['列印分鏡紙', 'Printer', storyboard],
  ])
}
function script() {
  const lines = [
    ['我今天乘電車去找一位老朋友。', '街道變了樣，怎樣才能認出那家店？', '原來他一直在碼頭等我！'],
    ['如果有一天，魚可以在天上飛……', '我第一件事就去買一對雨靴。', '下雨時，借一隻給你。'],
  ]
  let i = 0
  const local = !(typeof __WEEK_ONE__ !== 'undefined' && __WEEK_ONE__) && location.hostname === '127.0.0.1' && !!$('meta[name="dd365-local"][content="story"]')
  const d = dialog(
    '三句故事靈感',
    `<p class="fine">用三句對白交代起程、意外和結局。套用後，從本幕開始的三幕字幕會改變，錄音和動作不受影響。</p><ol id="ideas"></ol>
 <details class="inspire"><summary>用自己的 AI 構思故事</summary><div class="stack">
 <label class="field">主題<select id="theme">${themes.map((s, i) => '<option value="' + i + '">' + s + '</option>').join('')}</select></label>
 ${local ? btn('generate', '用本機 Qwen 4 構思三句對白', 'Sparkles', 'tint') + '<small>只會把主題編號交給這部 Mac，在本機生成對白。資源不足時會略過此步驟。</small>' : ''}
 <p class="fine">可以將以下要求複製到自己的 AI 工具，再在下方貼上 JSON。無須提交畫作、聲音或學生資料。</p>
 <textarea readonly id="promptText" aria-label="故事要求" rows="3"></textarea>
 <p class="fine" id="storyLength">每句建議 4 至 24 字，匯入時每句須有 4 至 30 字。</p>
 <textarea id="storyJSON" aria-label="貼上故事 JSON" aria-describedby="storyLength" placeholder='{"lines":["第一句…","第二句…","第三句…"]}' maxlength="1500" rows="2"></textarea>
 ${btn('readStory', '預覽三句對白', 'Eye')}
 <p id="storyStatus" role="status"></p></div></details>`,
    { foot: btn('another', '換一個', 'RefreshCcw') + btn('useLines', '套用字幕', 'Check', 'primary') },
  )
  const q = (s) => $(s, d)
  const status = (s) => (q('#storyStatus').textContent = s)
  function display() {
    q('#ideas').innerHTML = lines[i].map((s) => '<li>' + esc(s) + '</li>').join('')
  }
  function example() {
    q('#promptText').value = storyPrompt(+q('#theme').value)
  }
  q('#theme').onchange = example
  q('#promptText').onclick = (e) => e.target.select()
  function previewStory(input) {
    const found = storyLines(input)
    if (!found) {
      status('請核對格式。須有三句不同的中文對白，每句 4 至 30 字。')
      return
    }
    lines[2] = found
    i = 2
    display()
    status('')
    q('.inspire').open = false
    q('.sheet').scrollTop = 0
    q('#ideas').insertAdjacentHTML(
      'beforebegin',
      q('.review') ? '' : '<p class="fine review">套用前請先核對對白是否合適。</p>',
    )
  }
  display()
  example()
  onActions(
    {
      another: () => {
        i = (i + 1) % lines.length
        display()
      },
      readStory: () => {
        let input
        try {
          input = JSON.parse(q('#storyJSON').value)
        } catch {}
        previewStory(input)
      },
      generate: async (el) => {
        if (!local || el.disabled) return
        el.disabled = true
        status('等候本機生成三句對白…')
        try {
          const r = await fetch('/local/story', {
            method: 'POST',
            credentials: 'omit',
            redirect: 'error',
            headers: { 'Content-Type': 'application/json', 'X-DD365': 'story' },
            body: JSON.stringify({ theme: +q('#theme').value }),
          })
          if (!r.ok) throw Error('unavailable')
          const data = await r.json()
          if (d.open) previewStory(data)
        } catch {
          if (d.open) status('本機模型暫時未能提供可用對白。你可以繼續用內置故事。')
        } finally {
          el.disabled = false
        }
      },
      useLines: () => {
        ensure(index <= 13, '餘下空間不足三幕。')
        d.close()
        transact(() =>
          lines[i].forEach((s, j) => {
            if (!film.shots[index + j]) film.shots.push(continuation(film.shots.at(-1)))
            film.shots[index + j].line = s
          }),
        )
      },
    },
    d,
  )
}
onActions({ stop: () => stopNow?.(true), screen: expand })
const actions = {
  undo: () => undo(),
  redo: () => undo(true),
  watch: () => playback(true),
  one: () => playback(false),
  place: (b) => {
    if (shot().bg !== b.dataset.place) transact(() => (shot().bg = b.dataset.place))
  },
  action,
  voice,
  voiceOptions,
  timing,
  scene: (b) => switchShot(+b.dataset.shot, 0),
  newScene: () => insert(continuation(shot())),
  sceneActions: order,
  addActor: () => library(),
  cast: () => library('cast'),
  edit,
  export: exportMenu,
  library: () => library('clear'),
  storyboard,
  save,
  load: () => openWork((q) => replace(q, true), { max: 64 }),
  empty: () => reset(true),
  again: () => reset(false),
  script,
}
onActions(
  Object.fromEntries(
    Object.entries(actions).map(([key, f]) => [
      key,
      (el, e) => {
        if (!busy && ready) return f(el, e)
      },
    ]),
  ),
)
shortcuts({
  save: () => {
    if (!busy && ready) save()
  },
  undo: (redo) => {
    if (!busy && ready) undo(redo).catch(fault)
  },
})
// Both editors use the same puppets. Expose one readiness promise so the
// movie toolbar can mount immediately without painting half-loaded art.
let preparingStage
function prepareStage() {
  if (ready) return Promise.resolve(true)
  if (preparingStage) return preparingStage
  $('#stageRetry')?.remove()
  $('#app').inert = true
  preparingStage = loadStage().catch(() => loadStage()).then(() => {
    ready = true
    refresh()
    return true
  }).catch(() => {
    ready = false
    say('未能載入場景，請再試一次。')
    const retry = document.createElement('div')
    retry.id = 'stageRetry'
    retry.setAttribute('role', 'alert')
    retry.innerHTML = btn('retryStage', '重新載入場景', 'RotateCcw')
    $('.playarea').append(retry)
    $('button', retry).onclick = async () => {
      if (await prepareStage()) projection?.stageReady?.()
    }
    return false
  }).finally(() => {
    preparingStage = null
    $('#app').inert = false
  })
  return preparingStage
}
prepareStage()

// The director works against the same film as the original timeline, voice recorder, undo and exports.
export function booth() {
  return {
    prepareStage,
    here: () => ({ shot: shot(), t, who, index, busy, focus, ready, count: film.shots.length }),
    attach(hooks) {
      projection = hooks
      hooks.decorate(film)
      refresh()
    },
    choose(i) {
      if (!busy && ready && i >= 0 && i < film.shots.length) switchShot(i, film.shots[i].duration / 2)
    },
    setLens(lens) {
      if (!busy && ready) transact(() => { shot().lens = structuredClone(lens) })
    },
    exchange(wanted, slot) {
      if (busy || !ready || slot !== index) return false
      const q = { ...film, shots: film.shots.map((s, i) => i === slot ? wanted : s) }
      if (!validFilm(q)) return false
      transact(() => {
        const tokens = projection?.identities(film)
        film.shots[slot] = structuredClone(wanted)
        if (tokens) projection?.restore(film, tokens)
      })
      return true
    },
    // Both workspaces operate on one validated film, one undo history and one renderer.
    viewShots: () => film.shots,
    available: () => ['fish','robot',...film.actors.map(a=>a.id)],
    async adopt(actor, all = true) {
      if (!ready || busy) return false
      const target = all ? 'all' : 'replace'
      if (typeof actor === 'string') {
        if (!getActor(actor)) return false
        transact(() => castInto(actor, target))
      } else {
        if (!validFilm({...film, actors: [...film.actors, actor]})) return false
        await fromDrawing(actor, target)
      }
      return true
    },
    kidPlay: (all = false) => ready && !busy && playback(all),
    kidUndo: (redo = false) => ready && !busy && undo(redo),
    kidFile: (choice) => {
      if (!ready || busy) return
      if (choice === 'still') return still()
      if (choice === 'save') return save()
      if (choice === 'load') return actions.load()
      if (choice === 'reset') return reset(false)
      if (choice === 'export') return playback(true, true)
      if (choice === 'scene') return playback(false, true)
    },
    repaint: render,
    inspect(time) {
      if (!busy && ready) {
        t = clamp(time, 0, shot().duration)
        poses = pickup(shot(), t)
        render()
      }
    },
    stop: () => stopNow?.(true),
  }
}
