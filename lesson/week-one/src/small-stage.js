// icons: Clapperboard WandSparkles Drama PencilLine RotateCcw PawPrint MousePointerClick Rabbit Film Palette MessageCircleMore PersonStanding ChevronsRight Popcorn Footprints Spline
import { btn, icon, $, $$, on, tell, panel, esc, clamp, confirmBox } from './dom.js'
import { getActor, labels } from '../../first-five/src/stage.js'
import { showLimit } from '../../first-five/src/puppet-fields.js'
import { frameAt, pickup } from '../../first-five/src/timeline.js'
import { stageFrame } from './playhouse.js'
import { mapPoint, takeVoice } from './local-studio.js'
import { animateTrail, goTo, paths, pathRule } from './trail.js'
import { characterBook, nick, repaintBook } from './puppet-art.js'

const choices = [
  ['leap', '跳高', 'Rabbit'],
  ['circle', '繞圈', 'RotateCcw'],
  ['zig', '上下跳動', 'Spline'],
  ['wait', '停一停', 'Pause'],
]
const steps = [
  ['畫路線', 'Hand'],
  ['說一句', 'Mic'],
  ['看短片', 'Play'],
]
const shotName = (s, i) => labels[s?.bg] || '第 ' + (i + 1) + ' 幕'
export function playroom(api) {
  let simple = true,
    step = 0,
    draw = null,
    ticked = false,
    activeId = -1,
    justMade = false,
    lastMoved = null
  const root = document.body,
    c = $('#stage'),
    main = $('.puppetdesk'),
    play = $('.playarea')
  const doc = document.createElement('section'),
    scenes = document.createElement('div'),
    switcher = document.createElement('div')
  doc.className = 'pDesk'
  doc.setAttribute('aria-label', '三步拍戲')
  scenes.className = 'pScenes'
  switcher.className = 'pSwitch'
  switcher.innerHTML =
    btn('pToggle', '進階片場', 'SlidersHorizontal', 'ghost') + btn('pFile', '儲存故事', 'FolderOpen', 'ghost')
  $('#tools').before(switcher)
  main.prepend(scenes)
  play.after(doc)
  doc.innerHTML = `<div class="pSteps">${steps.map(([label, ic], i) => `<button type="button" data-w="pStep" data-v="${i}"><i>${i + 1}</i><b>${label}</b></button>`).join('')}</div><div class="pTask"></div>`
  const body = $('.pTask', doc),
    flag = $('[data-w=pToggle]', switcher)
  const deck = document.createElement('div')
  deck.className = 'pDeck'
  play.append(deck)
  root.classList.add('pKids')
  c.setAttribute('aria-label', '用手指畫出主角的路線，或直接點選目的地。')
  const showCue = (s, who, t) => {
    const { x, y } = frameAt(s.tracks[who], t),
      at = x < 620 ? 1 : -1
    const g = c.getContext('2d')
    const dx = x + at * 252,
      dy = clamp(y + 86, 160, 451)
    g.save()
    g.translate(dx, dy)
    g.scale(at, 1)
    g.shadowBlur = 6
    g.shadowColor = '#0b152c93'
    g.strokeStyle = '#fff9d1'
    g.lineWidth = 6.5
    g.lineCap = g.lineJoin = 'round'
    g.setLineDash([7, 16])
    g.beginPath()
    g.moveTo(-26, 18)
    g.bezierCurveTo(16, 128, 104, 89, 127, 25)
    g.bezierCurveTo(160, -48, 239, -87, 302, -30)
    g.stroke()
    g.setLineDash([])
    g.beginPath()
    g.moveTo(275, -28)
    g.lineTo(307, -26)
    g.lineTo(302, -59)
    g.stroke()
    g.restore()
  }
  function paint(s, p, active, grip, caption, t) {
    const a = api.here()
    if (!simple || a.busy || a.focus) return false
    stageFrame(c, s, p, -1, 1, caption, t, false, null)
    if (
      !draw &&
      step === 0 &&
      s.tracks.length === 1 &&
      lastMoved !== s.tracks[0] &&
      !justMade &&
      !root.classList.contains('wfocus')
    ) {
      const x = p[a.who]?.x
      if (x > 536 && x < 745) showCue(s, a.who, t)
    }
    return true
  }
  function paintScenes(shots) {
    $$('canvas', scenes).forEach((el, j) => {
      const q = shots[j]
      if (q) stageFrame(el, q, pickup(q, q.duration * 0.5), -1, 1, false, q.duration * 0.5)
    })
  }
  function update() {
    scenes.dataset.exercise='P0'+Math.min(3,api.here().index+1)
    if (!simple) return
    const { shot: s, index: i, t, who, busy, ready, count } = api.here()
    if (!ready || busy) return
    if (i !== activeId) {
      activeId = i
      step = 0
      justMade = false
    }
    const actor = nick(s.tracks[who].actor)
    const shots = api.viewShots()
    scenes.innerHTML = `<nav aria-label="選一幕">${shots.map((q, j) => `<button type="button" data-w="pScene" data-v="${j}" aria-label="第 ${j + 1} 幕 ${esc(shotName(q, j))}" aria-pressed="${j === i}"><canvas width="142" height="80"></canvas><span><small>第 ${j + 1} 幕</small><b>${esc(shotName(q, j))}</b></span>${q.audio ? icon('Volume2', 16) : ''}</button>`).join('')}</nav>
 ${btn('pAll', '播放全片', 'Play', 'pGold')}`
    paintScenes(shots)
    const nav = $('nav', scenes),
      current = $('[aria-pressed=true]', nav)
    if (current.offsetLeft + current.clientWidth > nav.clientWidth)
      nav.scrollLeft = Math.max(0, current.offsetLeft - (nav.clientWidth - current.clientWidth) / 2)
    deck.innerHTML =
      btn('pUndo', '上一步', 'Undo2', 'ghost', '', $('[data-do=undo]').disabled ? 'disabled' : '') +
      btn('pRehearse', '播放本幕', 'Play', 'pLight') +
      btn('pPerson', '換主角', 'Palette', 'ghost')
    $$('.pSteps button', doc).forEach((b, j) => b.setAttribute('aria-pressed', step === j))
    const hint = justMade
      ? '主角上台了！'
      : lastMoved === s.tracks[who]
        ? '路線畫好了！'
        : '帶' + actor + '去哪裏？'
    if (step === 0)
      body.innerHTML = `<div class="pBadge">${icon('Hand', 34)}</div><h2>${hint}</h2>
 <p>在舞台畫一條路線，<br class="pBreak">放手後，主角就會移動。</p>
 <div class="pTry"><span>或選一個動作</span>
 <div>${choices.map(([v, l, ic]) => btn('pMotion', l, ic, '', v)).join('')}</div></div>
 ${btn('pStep', '說對白', 'ArrowRight', 'pNext', 1)}`
    else if (step === 1)
      body.innerHTML = `<div class="pBadge">${icon('Mic', 34)}</div>
 <h2>${s.audio ? '聽聽自己的聲音' : '主角想說甚麼？'}</h2>
 <label class="pCaption"><span class="pFieldName">可以改寫對白</span><input type="text" aria-label="可以改寫對白" id="pCaption" maxlength="${Math.max(30, s.line.length)}" value="${esc(s.line)}" autocomplete="off" placeholder="試說一句…"></label>
 <p>${s.audio ? '按「播放本幕」重聽。' : '大聲讀出來，或錄下自己的聲音。'}</p>
 <div class="pButtons">${btn('pVoice', (s.audio ? '再錄' : '錄音') + ' · ' + s.duration + ' 秒', 'Mic', 'pCoral') + (s.audio ? btn('pMute', '移除錄音', 'Trash2', 'only') : '')}</div>
 ${btn('pStep', '看短片', 'ArrowRight', 'pNext', 2)}`
    else
      body.innerHTML = `<div class="pBadge">${icon('Popcorn', 35)}</div><h2>開場了！</h2><p>${count} 幕，合共 ${shots.reduce((u, x) => u + x.duration, 0)} 秒。</p>
 <div class="pFinal">${btn('pAll', '從頭播放', 'Play', 'pNext') + btn('pWatchTest','猜心情','Drama','pLight') + btn('pScene', i === count - 1 ? '返回第一幕' : '製作下一幕', 'Clapperboard', '', i === count - 1 ? 0 : i + 1) + btn('pFile', '儲存故事', 'Download', 'pLight')}</div>`
    if (step === 1) {
      const inp = $('#pCaption', doc)
      showLimit(inp, 'storyLineLimit')
      inp.addEventListener('input', () => {
        if (!api.here().busy) stageFrame(c, { ...s, line: inp.value }, pickup(s, t), -1, 1, true, t, false, null)
      })
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) inp.blur()
      })
    }
    root.dataset.pStep = String(step)
    c.style.cursor = step === 0 ? 'grab' : 'pointer'
  }
  // Blurring a caption should not replace the button that is receiving the tap.
  let editing = false
  function commitCaption() {
    const input = $('#pCaption', doc),
      { index, shot } = api.here()
    if (!input || input.value === shot.line) return
    editing = true
    try {
      api.exchange({ ...shot, line: input.value }, index)
    } finally {
      editing = false
    }
  }
  doc.addEventListener('focusout', (e) => {
    if (e.target.id === 'pCaption') commitCaption()
  })
  const free = () => api.here().ready && !api.here().busy && !draw
  function toggle() {
    if (!free()) return
    if (simple) commitCaption()
    simple = !simple
    root.classList.toggle('pKids', simple)
    flag.innerHTML =
      icon(simple ? 'SlidersHorizontal' : 'Drama') + '<span>' + (simple ? '進階片場' : '小導演') + '</span>'
    flag.setAttribute('aria-label', simple ? '進階片場' : '小導演')
    c.setAttribute(
      'aria-label',
      simple ? '用手指畫出主角的路線，或直接點選目的地。' : '操偶舞台，拖動身體或者關節',
    )
    if (simple) {
      step = 0
      update()
    }
    api.repaint()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function goStep(i) {
    if (!free()) return
    commitCaption()
    step = i
    update()
    api.repaint()
  }
  async function playNow(all) {
    if (!free()) return
    commitCaption()
    await api.kidPlay(all)
  }
  async function act(fn) {
    const { shot: s, t, who, index } = api.here()
    const current = s.tracks[who],
      f = getActor(current.actor)
    const track = animateTrail(current, s.duration, frameAt(current, t), fn, [f.ox, f.oy])
    const next = { ...s, tracks: s.tracks.map((q, j) => (j === who ? track : q)) }
    justMade = false
    if (!api.exchange(next, index)) {
      tell('未能更改這一幕，請再試。')
      return
    }
    lastMoved = api.here().shot.tracks[who]
    update()
    api.inspect(s.duration * 0.5)
    await playNow(false)
  }
  function enter(e) {
    if (!simple || !free() || !e.isPrimary || e.button !== 0 || api.here().focus) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (step !== 0) {
      if (step === 1) commitCaption()
      playNow(step === 2)
      return
    }
    c.setPointerCapture(e.pointerId)
    const { shot: s, t, who } = api.here()
    const base = frameAt(s.tracks[who], t),
      [x, y] = mapPoint(e, c)
    draw = { p: e.pointerId, pts: [[x, y, e.timeStamp]], s, t, base, who }
    c.style.cursor = 'grabbing'
  }
  function guide() {
    if (!draw) return
    const { s, t, pts, base, who } = draw,
      poses = pickup(s, t),
      [x, y] = pts.at(-1)
    const f = getActor(s.tracks[who].actor)
    const limX = clamp(f.ox * base.z + 12, 80, 290),
      limY = clamp(f.oy * base.z + 12, 52, 228)
    const pose = { ...base, x: clamp(x, limX, 1280 - limX), y: clamp(y, limY, 596 - limY) }
    poses[who] = pose
    stageFrame(c, s, poses, -1, 1, false, t, false, null)
    const g = c.getContext('2d')
    g.save()
    g.lineJoin = g.lineCap = 'round'
    g.shadowColor = '#0216258c'
    g.shadowBlur = 6
    g.strokeStyle = '#fff5a7'
    g.lineWidth = 7
    g.setLineDash([6, 17])
    g.beginPath()
    for (const [i, [x, y]] of pts.entries()) i ? g.lineTo(x, y) : g.moveTo(x, y)
    g.stroke()
    g.fillStyle = '#fff3ab'
    g.beginPath()
    g.arc(pts[0][0], pts[0][1], 13, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
  function trace(e) {
    if (!draw || e.pointerId !== draw.p) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const [x, y] = mapPoint(e, c),
      [a, b, t] = draw.pts.at(-1)
    if (draw.pts.length < 3600 && (Math.hypot(x - a, y - b) > 1.5 || e.timeStamp - t > 66))
      draw.pts.push([x, y, e.timeStamp])
    if (!ticked) {
      ticked = true
      requestAnimationFrame(() => {
        ticked = false
        guide()
      })
    }
  }
  function finish(e) {
    if (!draw || draw.p !== e.pointerId) return
    trace(e)
    const state = draw
    draw = null
    c.style.cursor = 'grab'
    if (c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId)
    if (e.type !== 'pointerup') {
      api.repaint()
      return
    }
    const path = state.pts,
      [x, y] = path.at(-1)
    const tap = path.every(([a, b]) => Math.hypot(x - a, y - b) < 18)
    act(tap ? goTo(state.base, x, y) : pathRule(path)).catch(() => tell('未能播放，請再畫一條路線。'))
  }
  c.addEventListener('pointerdown', enter, true)
  c.addEventListener('pointermove', trace, true)
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(k, finish, true)
  c.addEventListener(
    'keydown',
    (e) => {
      if (simple && ['Enter', ' '].includes(e.key)) {
        e.preventDefault()
        playNow(false)
      }
    },
    true,
  )
  function fileMenu() {
    if (!free()) return
    commitCaption()
    const d = panel(
      '儲存故事',
      `<div class="pExports">${[
        ['export', '下載全片', 'Film'],
        ['scene', '只下載本幕', 'Clapperboard'],
        ['still', '下載劇照', 'ImageDown'],
        ['save', '儲存故事作品檔', 'Save'],
        ['load', '打開故事', 'FolderOpen'],
        ['reset', '還原示例故事', 'RotateCcw'],
      ]
        .map(([k, n, ic]) => btn('pDo', n, ic, k === 'export' ? 'fill' : '', k))
        .join(
          '',
        )}</div><p class="wminor">故事作品檔包含圖畫、動作、對白和聲音。分享前請先徵得同意。離開前請儲存，作品不會自動儲存。</p>`,
      'pBook',
    )
    on(
      {
        pDo: (v) => {
          d.close()
          return api.kidFile(v)
        },
      },
      d,
    )
  }
  const tasks = {
    pToggle: toggle,
    pStep: (v) => goStep(+v),
    pScene: (v) => {
      commitCaption()
      step = 0
      api.choose(+v)
    },
    pPerson: () => {
      commitCaption()
      characterBook(api, () => {
        step = 0
        justMade = true
        update()
        api.repaint()
      })
    },
    pMotion: (v) => act(paths[v]),
    pRehearse: () => playNow(false),
    pAll: () => playNow(true),
    pVoice: () => {
      commitCaption()
      const s = api.here()
      takeVoice('錄下這一句', s.shot.line || '說一句對白。', s.shot.duration, (audio) => {
        if (api.exchange({ ...s.shot, audio }, s.index)) playNow(false)
      })
    },
    pMute: async () => {
      if (await confirmBox('移除這句錄音嗎？', '字幕和動作都會保留。', '移除')) {
        const { shot, index } = api.here()
        api.exchange({ ...shot, audio: '' }, index)
      }
    },
    pUndo: () => {
      commitCaption()
      return api.kidUndo()
    },
    pFile: fileMenu,
  }
  on(
    Object.fromEntries(
      Object.entries(tasks).map(([k, f]) => [
        k,
        (...a) => {
          if (free()) return f(...a)
        },
      ]),
    ),
  )
  const observer = new MutationObserver(() => {
    const busy = !!api.here().busy
    for (const e of [scenes, deck, doc]) e.inert = busy
  })
  observer.observe(root, { attributes: true, attributeFilter: ['class'] })
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        simple &&
        (e.ctrlKey || e.metaKey) &&
        ['s', 'z'].includes(e.key.toLowerCase()) &&
        !$('dialog[open]') &&
        !e.target.matches('input,textarea')
      )
        commitCaption()
    },
    true,
  )
  return {
    paint,
    resume() {
      if (!simple || draw) return
      paintScenes(api.viewShots())
      repaintBook(api.available())
      const inp = $('#pCaption', doc)
      const {shot, t} = api.here()
      if (inp && inp.value !== shot.line) {
        stageFrame(c, { ...shot, line: inp.value }, pickup(shot, t), -1, 1, true, t, false, null)
      }
    },
    update: () => {
      if (!editing) update()
    },
    reset: () => {
      lastMoved = null
      activeId = -1
      step = 0
      justMade = false
    },
    simple: () => simple,
  }
}
