import { activityText } from '../../../../lib/i18n.ts'
import { $, $$, esc, tell, icon } from '../dom.js'
import { button, events, drag, activeAttr, kindIcon } from './ui.js'
import { stickerGroups, places, cards, thumb } from './renderer.js'
import { audioContext, library } from './media.js'
import { colors } from './drawing.js'
import { clamp, isAudio, timeLabel, BLOCK } from './model.js'
import { blockStart } from './blocks.js'
import { soundPicture } from './sound-art.js'

const tabs = [
  ['props', '角色', 'PawPrint'],
  ['sets', '場景', 'Image'],
  ['draw', '畫筆', 'Paintbrush'],
  ['type', '文字', 'Type'],
  ['music', '音樂', 'Music2'],
  ['fx', '音效', 'AudioLines'],
  ['files', '匯入', 'FolderOpen'],
]
const groups = ['動物', '香港', '興趣', '打氣', '裝飾']
const audioClass = { music: '配樂', fx: '音效', voice: '旁白', audio: '錄音' }
export function shelf(s, host) {
  let section = 'props',
    group = 0,
    filter = '',
    query = '',
    choices = [],
    sample = null,
    session = 0
  const bar = $('.mvTabs', s.host)
  const checkOverflow = () => {
    const box = $('.mvAssets', host)
    if (box) box.classList.toggle('mvCanScroll', box.scrollHeight > box.clientHeight + 1)
  }
  const sizeObserver = new ResizeObserver(checkOverflow)
  bar.innerHTML = tabs
    .map(([k, name, ic]) => button('tab', name, ic, 'mvTab', k, activeAttr(section === k)))
    .join('')
  function stopAudition() {
    session++
    if (sample) {
      try {
        sample.node?.stop()
      } catch {}
      sample = null
    }
    for (const b of $$('[data-m=listen][aria-pressed=true]', host)) {
      b.setAttribute('aria-pressed', 'false')
      b.setAttribute('aria-label', b.title)
      b.innerHTML = icon('Play', 16)
    }
  }
  s.stopAudition = stopAudition
  async function audition(i, b) {
    const a = choices[i],
      same = sample?.a === a
    s.stop()
    if (same) return
    const k = ++session
    const ac = audioContext()
    sample = { a }
    b.setAttribute('aria-pressed', 'true')
    b.setAttribute('aria-label', '停止試聽' + a.name)
    b.innerHTML = icon('Square', 15)
    try {
      const buf = await s.media.bufferFor(a.id)
      if (session !== k) return
      const node = ac.createBufferSource(),
        gain = ac.createGain()
      sample.node = node
      node.buffer = buf
      gain.gain.value = 0.65
      node.connect(gain)
      gain.connect(ac.destination)
      node.onended = () => {
        if (k === session) stopAudition()
      }
      node.start(0, 0, Math.min(buf.duration, s.p.easy ? BLOCK : 14))
    } catch {
      if (k === session) {
        stopAudition()
        tell('未能試聽，請再試。')
      }
    }
  }
  function assetHTML(a, i) {
    const label = esc(a.name)
    const attr =
      'type="button" class="mvAsset" data-asset="' +
      i +
      '" aria-description="加入' +
      label +
      '" title="加入' +
      label +
      '"'
    if (isAudio(a)) {
      return (
        '<div class="mvSound"><button type="button" title="試聽' +
        label +
        '" aria-pressed="false" aria-label="試聽' +
        label +
        '" data-m="listen" data-val="' +
        i +
        '">' +
        icon('Play', 16) +
        '</button><button ' +
        attr +
        '>' +
        soundPicture(a.id) +
        '<span><strong>' +
        label +
        '</strong><small>' +
        esc(a.category || audioClass[a.kind]) +
        ' · ' +
        (a.duration < 10 ? a.duration.toFixed(1) + ' 秒' : timeLabel(a.duration, 0)) +
        '</small></span><i class="mvAssetGrip" aria-hidden="true">' +
        icon('Plus', 17) +
        '</i></button></div>'
      )
    }
    const wide = ['set', 'text', 'image', 'video'].includes(a.kind)
    return (
      '<button ' +
      attr +
      '><canvas aria-hidden="true" width="' +
      (wide ? 280 : 160) +
      '" height="150"></canvas><span>' +
      (a.kind === 'video' ? icon('Film', 13) : '') +
      label +
      '</span><i class="mvAssetGrip" aria-hidden="true"></i></button>'
    )
  }
  function showChoices() {
    const box = $('.mvAssets', host)
    if (!box) return
    const fileMode = section === 'files',
      sound = ['music', 'fx'].includes(section)
    if (sound) {
      const q = query.trim().toLocaleLowerCase()
      choices = library.filter(
        (a) =>
          a.kind === section &&
          (!filter || a.category === filter) &&
          (!q || [a.name, a.category, a.en, a.id].join(' ').toLocaleLowerCase().includes(q)),
      )
    } else if (fileMode) choices = s.p.files.map((k) => s.media.metadata(k)).filter(Boolean)
    else if (section === 'sets') choices = [...places]
    else if (section === 'props') choices = stickerGroups[group]
    else if (section === 'type') choices = cards
    else choices = []
    box.innerHTML = choices.map(assetHTML).join('')
    if (!choices.length && sound)
      box.innerHTML =
        '<p class="mvTip">' + (query || filter ? '找不到相符的聲音。' : '可以匯入自己的聲音。') + '</p>'
    if (!choices.length && fileMode)
      box.innerHTML =
        '<div class="mvDropzone">' + icon('ImagePlus', 30) + '<p>把相片、影片或聲音拖到這裏。</p></div>'
    repaint()
    if (section === 'sets') {
      const swatches = colors.map((v) => {
        const i = choices.push({ kind: 'color', color: v, name: '純色背景' }) - 1
        return (
          '<button type="button" class="mvColor" aria-label="加入純色背景 ' +
          v +
          '" data-asset="' +
          i +
          '" style="--hue:' +
          v +
          '"></button>'
        )
      })
      box.insertAdjacentHTML('beforeend', '<div class="mvBgs">' + swatches.join('') + '</div>')
    }
    checkOverflow()
  }
  function drawShelf() {
    const current = tabs.find(([key]) => key === section)
    const sounds = library.filter((a) => a.kind === section)
    let title =
      {
        props: '角色貼紙',
        sets: '更換場景',
        type: '加入文字',
        music: '背景音樂',
        fx: '音效庫',
        files: '我的素材',
      }[section] || current[1]
    const sound = ['music', 'fx'].includes(section)
    let controls = ''
    if (section === 'props') {
      controls =
        '<div class="mvGroups">' +
        groups.map((name, i) => button('category', name, '', '', i, activeAttr(group === i))).join('') +
        '</div>'
    }
    if (section === 'sets')
      controls = s.p.easy
        ? '<p class="mvTip">點一張圖，換掉這格的場景。</p>' + button('append', '加一格', 'Plus', 'mvAccent')
        : '<p class="mvTip">按一下更換本幕，或拖到時間軸加一幕。</p>' +
          button('append', '加一幕', 'Plus', 'mvAccent')
    if (section === 'files') {
      controls =
        button('import', '選擇檔案', 'Upload', 'mvAccent') +
        button('record', '錄旁白', 'Mic', 'mvSoft') +
        (s.p.easy
          ? '<p class="mvTip">相片或影片接在片尾。影片和錄音先用開頭 4 秒，進階模式可以用全段。</p>'
          : '<p class="mvTip">按一下接在片尾。拖到畫面便可疊放相片或短片。</p>')
    }
    if (section === 'type') controls = '<p class="mvTip">選擇一款，再寫上自己的話。</p>'
    if (sound) {
      const kinds = [...new Set(sounds.map((a) => a.category))]
      controls =
        '<div class="mvSearch"><label>' +
        icon('Search', 17) +
        '<input type="search" aria-label="搜尋' +
        title +
        '" placeholder="搜尋' +
        title +
        '" value="' +
        esc(query) +
        '"></label>' +
        '<select aria-label="聲音分類"><option value="">全部分類</option>' +
        kinds.map((g) => '<option value="' + esc(g) + '" ' + (g === filter ? 'selected' : '') + '>' + esc(g) + '</option>').join('') +
        '</select></div>' +
        (s.p.easy
          ? '<p class="mvTip mvListenTip">' +
            icon('Play', 13) +
            ' 試聽　' +
            icon('Plus', 15) +
            ' 放進第 <b class="mvPickNumber">' +
            (1 + blockStart(s.p, s.time) / BLOCK) +
            '</b> 格</p>'
          : section === 'fx'
            ? button('record', '錄旁白', 'Mic', 'mvSoft')
            : button('importAudio', '匯入聲音', 'Upload', 'mvSoft') +
              '<p class="mvTip">按名稱更換配樂，或拖到時間軸混音。</p>')
    }
    host.innerHTML =
      '<div class="mvPaneHead"><h2>' +
      title +
      (sound ? ' <small>' + sounds.length + '</small>' : '') +
      '</h2>' +
      (sound && s.p.easy
        ? section === 'fx'
          ? button('record', '錄旁白', 'Mic', 'mvSoft')
          : button('importAudio', '匯入', 'Upload', 'mvSoft')
        : '') +
      button('closePane', '關閉素材', 'X', 'mvIcon mvSmallOnly') +
      '</div>' +
      controls +
      '<div class="mvAssets" data-shelf="' +
      section +
      '"></div>' +
      (section === 'props' ? '<p class="mvFoot">' + icon('Hand', 15) + '按一下或拖到畫面</p>' : '')
    if (sound) {
      $('input', host).oninput = (e) => {
        stopAudition()
        query = e.target.value
        showChoices()
      }
      $('select', host).onchange = (e) => {
        stopAudition()
        filter = e.target.value
        showChoices()
      }
    }
    sizeObserver.disconnect()
    sizeObserver.observe($('.mvAssets', host))
    showChoices()
  }
  function tab(k) {
    if (s.locked || !s.ready) return
    s.assetRow = null
    s.stop()
    if (k === 'draw') return s.draw()
    if (k !== section) {
      query = ''
      filter = ''
    }
    section = k
    for (const el of $$('[data-m=tab]', bar)) el.setAttribute('aria-pressed', el.dataset.val === k)
    drawShelf()
    s.openPane('assets')
  }
  events(bar, { tab }, tell)
  events(
    host,
    {
      category: (i) => {
        group = +i
        drawShelf()
      },
      listen: audition,
    },
    tell,
  )
  function insert(a, opts) {
    stopAudition()
    s.add(a, opts || (s.p.easy && s.assetRow ? { row: s.assetRow } : undefined))
  }
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-asset]')
    if (b && e.detail === 0 && !s.locked) insert(choices[b.dataset.asset])
  })
  host.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-asset]')
    if (!b || e.button !== 0 || !e.isPrimary || s.locked) return
    const a = choices[b.dataset.asset]
    const ghost = document.createElement('div')
    ghost.className = 'mvGhost'
    ghost.innerHTML = (soundPicture(a.id) || icon(kindIcon(a.kind))) + '<b>' + esc(a.name) + '</b>'
    const page = $('.mvPage', s.host)
    let moved = false
    const point = (q) => {
      const spot = s.stage.dropPoint(q)
      const target = s.timeline.point(q, true)
      page.classList.toggle('mvTarget', !!spot)
      return spot || target
    }
    drag(
      e,
      (q) => {
        if (!moved && Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 7) return
        if (!moved) {
          moved = true
          s.stop()
          document.body.append(ghost)
          s.host.classList.add('mvDraggingAsset')
        }
        const can = point(q)
        ghost.classList.toggle('mvHover', !!can)
        ghost.style.transform =
          'translate(' +
          clamp(q.clientX + 12, 0, innerWidth - 145) +
          'px,' +
          Math.max(0, q.clientY - 42) +
          'px)'
      },
      (q, ok) => {
        const destination = ok && moved ? point(q) : null
        ghost.remove()
        page.classList.remove('mvTarget')
        s.timeline.clearDrop()
        s.host.classList.remove('mvDraggingAsset')
        if (ok && (!moved || destination)) insert(a, destination || undefined)
      },
      b,
    )
  })
  function repaint() {
    for (const el of $$('[data-asset] canvas', host)) {
      const asset = choices[el.parentElement.dataset.asset]
      if (!asset) continue
      const tile = section === 'type'
        ? { ...asset, text: activityText(s.host.lang, asset.text) }
        : asset
      thumb(el, tile, s.media)
    }
  }
  return {
    repaint,
    tab,
    drawShelf,
    refreshFiles: () => {
      if (section === 'files') showChoices()
      const here = $('.mvPickNumber', host)
      if (here) here.textContent = 1 + blockStart(s.p, s.time) / BLOCK
    },
  }
}
