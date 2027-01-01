import { $, $$, esc, icon, tell } from '../dom.js'
import {
  item,
  lane,
  isAudio,
  isScene,
  inRow,
  scenes,
  length,
  clamp,
  sec,
  LIMIT,
  snap,
  end,
  trim,
  place,
  reorderScene,
  moveRow,
  timeLabel,
} from './model.js'
import { thumb } from './renderer.js'
import { storyboard } from './storyboard.js'
import { soundPicture } from './sound-art.js'
import { waveform } from './media.js'
import { button, drag, events, activeAttr, clockName, kindIcon } from './ui.js'

const small = (key, name, ic, val = '') => button(key, name, ic, 'mvIcon', val)
const rowIcon = (r) =>
  ({ text: 'Type', prop: 'PawPrint', scene: 'Film', music: 'Music2', fx: 'AudioLines' })[r.id] ||
  (r.kind === 'layer' ? 'Layers2' : 'Mic')
export function timeline(s, host) {
  let scale = 80,
    zoom = 1,
    snapping = true,
    moving = false,
    paintQueued = false
  host.innerHTML =
    '<div class="mvEditBar"><div class="mvMode" role="group" aria-label="剪接模式">' +
    button('mode', '簡易', 'LayoutGrid', '', 'easy', activeAttr(true)) +
    button('mode', '進階', 'SlidersHorizontal', '', 'advanced', activeAttr(false)) +
    '</div><h2>' +
    icon('Layers3') +
    '時間軸</h2><div class="mvEditActions">' +
    button('split', '分割', 'Scissors') +
    button('duplicate', '複製', 'Copy') +
    button('delete', '刪除', 'Trash2') +
    button('when', '時間', 'Clock3') +
    button('playBlock', '播放這格', 'Play', 'mvForEasy') +
    button('append', '加一格', 'Plus', 'mvForEasy mvAccent') +
    '</div><div class="mvZoom">' +
    button('snap', '對齊', 'ScanLine', 'mvIcon', '', activeAttr(snapping)) +
    small('out', '縮小時間軸', 'Minus') +
    '<input type="range" aria-label="時間軸比例" min="1" max="8" step=".25" value="1">' +
    small('in', '放大時間軸', 'Plus') +
    small('fit', '顯示全片', 'Maximize2') +
    '</div></div><div class="mvScroll" tabindex="0" role="region" aria-label="時間軸，拖動片段或兩端的把手">' +
    '<div class="mvGrid"><div class="mvTicker"><div class="mvRuler" aria-hidden="true"></div>' +
    button('addRow', '加圖層', 'Plus', 'mvCorner') +
    '</div><div class="mvRows"></div><div class="mvIndicator"><b></b></div><div class="mvDropLine" hidden></div></div></div>' +
    '<div class="mvBoard" tabindex="0" role="region" aria-label="簡易時間軸，每格 4 秒，拖動場景可改次序"></div>'
  const blocks = storyboard(s, $('.mvBoard', host))
  const view = $('.mvScroll', host),
    grid = $('.mvGrid', host),
    rows = $('.mvRows', host),
    ruler = $('.mvRuler', host),
    indicator = $('.mvIndicator', host),
    marker = $('.mvDropLine', host),
    slider = $('.mvZoom input', host)
  const left = () => $('.mvCorner', host).offsetWidth
  const at = (e) => (e.clientX - ruler.getBoundingClientRect().left) / scale
  const findRow = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-row]')?.dataset.row
  function flag(row) {
    for (const r of $$('.mvRow', rows)) r.classList.toggle('mvTarget', r.dataset.row === row)
  }
  function markerAt(t) {
    marker.hidden = t == null
    if (t != null) marker.style.transform = 'translateX(' + t * scale + 'px)'
  }
  function point(e, show = false) {
    if (s.p.easy) return blocks.point(e, show)
    const box = view.getBoundingClientRect()
    const inside =
      e.clientY >= box.top && e.clientY < box.bottom && e.clientX >= box.left + left() && e.clientX <= box.right
    const row = inside ? findRow(e) : null
    let t = clamp(at(e), 0, LIMIT)
    t = snapping ? snap(s.p, null, t, 7 / scale, s.time, false) : sec(t)
    if (show) {
      flag(row)
      markerAt(inside ? t : null)
    }
    return inside ? { row, t } : null
  }
  function clearDrop() {
    if (s.p.easy) return blocks.clearDrop()
    flag(null)
    markerAt(null)
  }
  function paintRuler() {
    const width = Math.max(120, view.clientWidth - left() - 36)
    const seconds = Math.max(6, length(s.p))
    scale = Math.min(640, (width / seconds) * zoom)
    const w = Math.max(width, seconds * scale)
    const unit = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 20, 30, 45, 60].find((n) => n * scale >= 60) || 60
    grid.style.setProperty('--marks', unit * scale + 'px')
    grid.style.setProperty('--beats', (unit * scale) / 4 + 'px')
    grid.style.setProperty('--wide', w + 'px')
    const count = Math.floor(w / (scale * unit) + 0.0001)
    ruler.innerHTML = Array.from({ length: count + 1 }, (_, i) => {
      let time = sec(i * unit)
      return (
        '<span style="left:' +
        time * scale +
        'px">' +
        (time < 60 ? time + ' 秒' : timeLabel(time, unit < 1 ? 1 : 0)) +
        '</span>'
      )
    }).join('')
    grid.style.width = 'calc(var(--wide) + var(--side) + 36px)'
  }
  function clipHTML(c) {
    const w = Math.max(6, c.len * scale - 3),
      selected = s.id === c.id
    const sound = isAudio(c),
      scene = isScene(c),
      kind = sound
        ? c.kind === 'music'
          ? 'music'
          : 'fx'
        : scene
          ? 'scene'
          : c.kind === 'text'
            ? 'text'
            : 'prop'
    const label = clockName(c) || '文字'
    const title = label + '，第 ' + c.start + ' 秒開始，長 ' + c.len + ' 秒'
    const handles = selected
      ? '<i class="mvTrim" data-edge="left"></i><i class="mvTrim" data-edge="right"></i>'
      : ''
    const image = scene
      ? '<canvas class="mvFrames" width="' +
        Math.max(24, Math.min(2240, Math.round(w * 1.5))) +
        '" height="84"></canvas>'
      : sound
        ? '<canvas class="mvWave" width="' +
          Math.min(2000, Math.max(50, Math.round(w * 1.4))) +
          '" height="60"></canvas>'
        : c.kind === 'text'
          ? icon('Type', 15)
          : '<canvas class="mvStamp" width="84" height="72"></canvas>'
    const size =
      (w < 150 ? ' compact' : '') +
      (w < 98 ? ' tight' : '') +
      (w < 53 ? ' short' : '') +
      (w < 33 ? ' tiny' : '')
    return (
      '<button type="button" class="mvClip mvC-' +
      kind +
      size +
      (c.kind === 'text' || c.file ? '" data-learner-text="true' : '') +
      '" data-clip="' +
      c.id +
      '" style="left:' +
      (c.start * scale + 1.5) +
      'px;width:' +
      w +
      'px" ' +
      (w < 53 ? 'aria-label' : 'aria-description') +
      '="' +
      esc(title) +
      '" title="' +
      esc(title) +
      '" ' +
      activeAttr(selected) +
      '>' +
      image +
      (sound && w > 31 ? soundPicture(c.art) : '') +
      '<strong>' +
      (sound && !['fx', 'music'].includes(c.kind) ? icon(kindIcon(c.kind), 14) : '') +
      esc(label) +
      '</strong><small>' +
      c.len +
      ' 秒</small>' +
      handles +
      '</button>'
    )
  }
  function clipArt(el, c) {
    const canvas = $('canvas', el)
    if (!canvas) return
    if (isScene(c)) {
      const still = document.createElement('canvas')
      still.width = 146
      still.height = 84
      thumb(still, c, s.media)
      const g = canvas.getContext('2d')
      const w = canvas.width / Math.max(1, Math.round(canvas.width / 146))
      for (let i = 0; i < canvas.width - 0.01; i += w) g.drawImage(still, i, 0, w, 84)
    } else if (isAudio(c)) {
      const a = s.media.metadata(c.art)
      if (a?.peaks) waveform(canvas, a.peaks, c.cut / a.duration, c.len / a.duration)
    } else thumb(canvas, c, s.media)
  }
  function render() {
    const easy = !!s.p.easy
    for (const b of $$('.mvMode button', host))
      b.setAttribute('aria-pressed', String(easy === (b.dataset.val === 'easy')))
    for (const b of $$('.mvEditActions button', host)) {
      b.disabled =
        b.dataset.m === 'append'
          ? length(s.p) >= LIMIT
          : b.dataset.m === 'playBlock'
            ? !length(s.p)
            : !s.selected()
    }
    const dup = $('.mvEditActions [data-m=duplicate]', host)
    const name = easy ? '複製這格' : '複製'
    dup.title = name
    dup.setAttribute('aria-label', name)
    $('span', dup).textContent = name
    if (easy) {
      if (rows.childElementCount) rows.replaceChildren()
      return blocks.render()
    }
    if (!view.clientWidth) return
    const board = $('.mvBoard', host)
    if (board.childElementCount) board.replaceChildren()
    const x = view.scrollLeft,
      y = view.scrollTop
    paintRuler()
    const p = s.p
    rows.innerHTML = p.rows
      .map((r) => {
        const clips = inRow(p, r.id)
        return (
          '<div class="mvRow ' +
          (r.off ? 'isOff' : '') +
          '" data-row="' +
          r.id +
          '" data-group="' +
          r.kind +
          '">' +
          '<div class="mvLane">' +
          clips.map(clipHTML).join('') +
          (!clips.length
            ? '<span class="mvEmpty">' +
              (r.kind === 'sound' ? '拖放聲音' : r.kind === 'scene' ? '加入場景或影片' : '拖放文字或角色') +
              '</span>'
            : '') +
          '</div>' +
          '<div class="mvTrack"><button class="mvRowHead" data-row-btn="' +
          r.id +
          '" title="' +
          esc(r.name) +
          ' · 調整圖層" aria-label="' +
          esc(r.name) +
          '圖層選項">' +
          icon(rowIcon(r), 16) +
          '<span>' +
          esc(r.name) +
          '</span></button>' +
          small(
            'toggleRow',
            (r.off ? '開啟' : '關閉') + r.name,
            r.off ? 'EyeOff' : r.kind === 'sound' ? 'Volume2' : 'Eye',
            r.id,
          ) +
          '</div></div>'
        )
      })
      .join('')
    repaint()
    view.scrollLeft = x
    view.scrollTop = y
    $('.mvZoom [data-m=out]', host).disabled = zoom <= 1
    $('.mvZoom [data-m=in]', host).disabled = zoom >= 8
    clock()
  }
  function clock(follow = false) {
    if (s.p.easy) return blocks.clock(follow)
    const x = s.time * scale
    indicator.style.transform = 'translateX(' + x + 'px)'
    if (follow && (x - view.scrollLeft > view.clientWidth - left() - 12 || x < view.scrollLeft))
      view.scrollLeft = Math.max(0, x - (view.clientWidth - left()) * 0.32)
  }
  function reveal(id) {
    if (s.p.easy) return blocks.reveal(id)
    const b = $('[data-clip="' + id + '"]', rows)
    if (!b) return
    const a = view.getBoundingClientRect(),
      r = b.getBoundingClientRect()
    if (r.top < a.top + ruler.offsetHeight) view.scrollTop += r.top - a.top - ruler.offsetHeight - 4
    else if (r.bottom > a.bottom) view.scrollTop += r.bottom - a.bottom + 5
    clock(true)
  }
  function setZoom(n) {
    if (s.p.easy) return
    const center = (view.clientWidth - left()) / 2
    const offset = clamp(s.time * scale - view.scrollLeft, 0, center * 2)
    zoom = clamp(n, 1, 8)
    slider.value = zoom
    render()
    view.scrollLeft = zoom === 1 ? 0 : s.time * scale - offset
  }
  slider.oninput = () => setZoom(+slider.value)
  const queueRender = () => {
    if (paintQueued || moving) return
    paintQueued = true
    requestAnimationFrame(() => {
      paintQueued = false
      if (!moving) render()
    })
  }
  new ResizeObserver(() => {
    if (!s.p.easy) queueRender()
  }).observe(view)
  const syncEdge = () => grid.classList.toggle('atOrigin', view.scrollLeft < 1)
  view.addEventListener('scroll', syncEdge, { passive: true })
  syncEdge()
  function scroll(e) {
    const r = view.getBoundingClientRect()
    if (e.clientX < r.left + left() + 12) view.scrollLeft -= 12
    else if (e.clientX > r.right - 18) view.scrollLeft += 12
    if (e.clientY < r.top + 35) view.scrollTop -= 10
    else if (e.clientY > r.bottom - 16) view.scrollTop += 10
  }
  function rowDrag(e, el) {
    const id = el.dataset.rowBtn
    let moved = false,
      target
    drag(
      e,
      (q) => {
        if (!moved && Math.abs(q.clientY - e.clientY) < 6) return
        moved = true
        scroll(q)
        target = findRow(q)
        if (lane(s.p, target)?.kind !== lane(s.p, id)?.kind) target = null
        flag(target)
      },
      (q, done) => {
        clearDrop()
        if (!done) return
        if (!moved) return s.layerMenu(id)
        if (target && target !== id) s.commit(() => moveRow(s.p, id, target))
      },
      grid,
    )
  }
  function moveClip(e, el) {
    const c = item(s.p, el.dataset.clip)
    const edge = e.target.closest('[data-edge]')?.dataset.edge
    const from = at(e),
      offset = from - c.start
    let moved = false,
      target = c.row,
      val = c.start,
      sceneIndex = 0
    const parent = el.parentElement
    const oldTime = s.time
    const badge = document.createElement('span')
    badge.className = 'mvDragLabel'
    function show(q) {
      if (!moved && Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 5) return
      if (!moved) {
        el.classList.add('mvFloating')
        host.append(badge)
      }
      moved = moving = true
      scroll(q)
      const t = at(q)
      target = findRow(q)
      if (lane(s.p, target)?.kind !== lane(s.p, c.row).kind) target = c.row
      if (edge) {
        const proposed = (edge === 'left' ? c.start : end(c)) + t - from
        val = snapping ? snap(s.p, c, proposed, 7 / scale, oldTime, false) : sec(proposed)
        const p = { ...s.p, clips: s.p.clips.map((b) => ({ ...b })), rows: s.p.rows.map((r) => ({ ...r })) }
        let b
        try {
          b = trim(p, item(p, c.id), edge, val)
        } catch {
          return
        }
        el.style.width = Math.max(6, b.len * scale - 3) + 'px'
        el.style.left = (edge === 'left' ? end(c) - b.len : c.start) * scale + 1.5 + 'px'
        markerAt(edge === 'left' ? end(c) - b.len : c.start + b.len)
        badge.textContent = b.len + ' 秒'
      } else {
        if (isScene(c)) {
          const other = scenes(s.p).filter((b) => b.id !== c.id)
          sceneIndex = other.filter((b) => t > b.start + b.len / 2).length
          val = sec(other.slice(0, sceneIndex).reduce((n, b) => n + b.len, 0))
        } else {
          const proposed = t - offset
          val = clamp(snapping ? snap(s.p, c, proposed, 8 / scale, oldTime) : sec(proposed), 0, LIMIT - c.len)
        }
        flag(target)
        markerAt(val)
        const row = $('[data-row="' + target + '"] .mvLane', rows)
        const dy = row.getBoundingClientRect().y - parent.getBoundingClientRect().y
        el.style.transform = 'translate(' + (val - c.start) * scale + 'px,' + dy + 'px)'
        badge.textContent = isScene(c) ? '第 ' + (sceneIndex + 1) + ' 幕' : timeLabel(val, 2)
      }
      badge.style.left = clamp(q.clientX - 36, 4, innerWidth - 96) + 'px'
      badge.style.top = Math.max(4, q.clientY - 57) + 'px'
    }
    drag(
      e,
      show,
      (q, done) => {
        if (done) show(q)
        moving = false
        badge.remove()
        clearDrop()
        if (!done) return render()
        if (!moved) return s.select(c.id, clamp(from, c.start, end(c) - 0.001))
        s.commit(() => {
          const result = edge
            ? trim(s.p, c, edge, val)
            : isScene(c)
              ? reorderScene(s.p, c, sceneIndex)
              : place(s.p, c, val, target)
          s.id = result.id
          s.time = clamp(
            edge === 'right'
              ? end(result) - 0.01
              : edge === 'left'
                ? result.start
                : result.start + c.len * 0.25,
            result.start,
            end(result) - 0.001,
          )
        })
      },
      grid,
    )
  }
  grid.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || s.locked || e.target.closest('[data-m]')) return
    s.stop()
    const row = e.target.closest('[data-row-btn]'),
      el = e.target.closest('[data-clip]')
    if (!row && !el && e.target.closest('.mvTrack')) return
    e.preventDefault()
    if (el || row) {
      ;(el || row).focus({ preventScroll: true })
      if (row) rowDrag(e, row)
      else moveClip(e, el)
      return
    }
    const seek = (q) => s.seek(clamp(at(q), 0, length(s.p)))
    seek(e)
    drag(e, seek, () => {}, grid)
  })
  grid.addEventListener('click', (e) => {
    if (e.detail !== 0 || s.locked) return
    const id = e.target.closest('[data-clip]')?.dataset.clip,
      row = e.target.closest('[data-row-btn]')?.dataset.rowBtn
    if (id) {
      const c = item(s.p, id)
      s.select(id, c.start + c.len * 0.5)
      $('[data-clip="' + id + '"]', grid)?.focus({ preventScroll: true })
    } else if (row) s.layerMenu(row)
  })
  events(
    host,
    {
      out: () => setZoom(zoom - 0.5),
      in: () => setZoom(zoom + 0.5),
      fit: () => setZoom(1),
      snap: (_, b) => {
        snapping = !snapping
        b.setAttribute('aria-pressed', snapping)
        tell(snapping ? '片段會自動對齊。' : '可以自由移動片段。')
      },
      toggleRow: (id) =>
        s.commit(() => {
          const r = lane(s.p, id)
          r.off = !r.off
        }),
    },
    tell,
  )
  function repaint() {
    if (s.p.easy) return blocks.repaint()
    for (const b of $$('[data-clip]', rows)) {
      const c = item(s.p, b.dataset.clip)
      if (c) clipArt(b, c)
    }
  }
  return { render, repaint, clock, reveal, point, clearDrop, setZoom }
}
