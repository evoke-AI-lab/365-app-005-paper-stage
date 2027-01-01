import { $, $$, esc, icon } from '../dom.js'
import { BLOCK, clamp, item, isAudio, isScene, lane, length, scenes } from './model.js'
import { blockCount, blockStart, inBlock, moveBlock } from './blocks.js'
import { activeAttr, clockName, drag, kindIcon } from './ui.js'
import { thumb } from './renderer.js'
import { soundPicture } from './sound-art.js'

const labels = {
  scene: ['場景', 'Image', 'sets'],
  prop: ['角色', 'PawPrint', 'props'],
  text: ['文字', 'Type', 'type'],
  fx: ['音效', 'AudioLines', 'fx'],
  music: ['音樂', 'Music2', 'music'],
}
function trackInfo(p, row) {
  if (labels[row.id]) return labels[row.id]
  const first = p.clips.find((c) => c.row === row.id)
  if (row.kind === 'sound') {
    if (first?.kind === 'voice') return ['旁白', 'Mic', 'fx']
    if (first?.kind === 'music') return labels.music
    return labels.fx
  }
  if (first?.kind === 'text') return labels.text
  return [row.name.startsWith('圖層') ? '角色' : row.name, 'PawPrint', 'props']
}

function cell(c, name, tab, i, selected) {
  const pos = ' data-slot="' + i + '"'
  const prefix = '第 ' + (i + 1) + ' 格，'
  if (!c)
    return (
      '<button type="button" class="mvBlankCell"' +
      pos +
      ' data-pick="' +
      tab +
      '" aria-label="' +
      prefix +
      '加入' +
      esc(name) +
      '">' +
      icon('Plus', 18) +
      '</button>'
    )
  const title = clockName(c) || name
  const kind = isScene(c)
    ? 'scene'
    : isAudio(c)
      ? c.kind === 'music'
        ? 'music'
        : 'fx'
      : c.kind === 'text'
        ? 'text'
        : 'prop'
  const art = isAudio(c)
    ? soundPicture(c.art) || icon(kindIcon(c.kind), 20)
    : c.kind === 'text'
      ? ''
      : isScene(c)
        ? '<canvas width="256" height="144" aria-hidden="true"></canvas>'
        : '<canvas width="112" height="92" aria-hidden="true"></canvas>'
  return (
    '<button type="button" class="mvClip mvBlock mvC-' +
    kind +
    '" data-clip="' +
    c.id +
    '"' +
    pos +
    (c.kind === 'text' || c.file ? ' data-learner-text' : '') +
    ' aria-label="' +
    prefix +
    esc(title) +
    '，4 秒" title="' +
    esc(title) +
    ' · ' +
    prefix +
    '4 秒" ' +
    activeAttr(selected) +
    '>' +
    art +
    '<strong>' +
    esc(title) +
    '</strong></button>'
  )
}

export function storyboard(s, view) {
  let active = -1,
    target = -1,
    dragRow = null
  const head = (i) => $('.mvBlockTitle[data-slot="' + i + '"]', view)
  function highlight(i, cls, value) {
    if (i < 0) return
    const row = cls === 'mvLanding' && dragRow ? '[data-row="' + dragRow + '"] ' : ''
    for (const el of $$(row + '[data-slot="' + i + '"]', view)) el.classList.toggle(cls, value)
  }
  function focusColumn(i) {
    const b = head(i)
    if (!b) return
    const left = $('.mvCornerLabel', view).getBoundingClientRect().right
    const right = view.getBoundingClientRect().left + view.clientWidth
    const col = b.getBoundingClientRect()
    if (col.left < left) view.scrollLeft += col.left - left - 4
    else if (col.right > right) view.scrollLeft += col.right - right + 4
  }
  function clock(follow) {
    if (!s.p.easy || !view.clientWidth) return
    const i = blockStart(s.p, s.time) / BLOCK
    if (active !== i) {
      highlight(active, 'mvHere', false)
      head(active)?.removeAttribute('aria-current')
      active = i
      highlight(i, 'mvHere', true)
      head(i)?.setAttribute('aria-current', 'step')
      if (follow) focusColumn(i)
    }
    head(i)?.style.setProperty('--played', 100 * clamp(s.time / BLOCK - i, 0, 1) + '%')
  }
  function render() {
    const { p } = s
    const n = blockCount(p)
    const left = view.scrollLeft,
      top = view.scrollTop
    const cols = Array.from({ length: n || 1 }, (_, i) => i)
    const rows = [
      lane(p, 'scene'),
      ...p.rows.filter((r) => r.kind !== 'scene' && (labels[r.id] || p.clips.some((c) => c.row === r.id))),
    ]
    view.style.setProperty('--count', n || 1)
    view.innerHTML =
      '<div class="mvBlockBand mvBlockHeader"><div class="mvCornerLabel">' +
      icon('Clock3', 15) +
      '每格 4 秒</div>' +
      cols
        .map(
          (i) =>
            '<button type="button" class="mvBlockTitle" data-slot="' +
            i +
            '" aria-description="第 ' +
            (i + 1) +
            ' 格，' +
            i * BLOCK +
            ' 至 ' +
            (i + 1) * BLOCK +
            ' 秒"' +
            (n ? '' : ' disabled') +
            '><b>' +
            (i + 1) +
            '</b><span>' +
            i * BLOCK +
            '–' +
            (i + 1) * BLOCK +
            ' 秒</span></button>',
        )
        .join('') +
      '</div>' +
      rows
        .map((r) => {
          const [name, ic, tab] = trackInfo(p, r)
          return (
            '<div class="mvBlockBand' +
            (r.off ? ' isOff' : '') +
            '" data-row="' +
            r.id +
            '">' +
            '<button type="button" class="mvBlockLabel" data-pick="' +
            tab +
            '" aria-label="選擇' +
            esc(name) +
            '">' +
            icon(ic, 18) +
            '<span>' +
            esc(name) +
            '</span></button>' +
            cols
              .map((i) => {
                const c = inBlock(p, r.id, i * BLOCK)
                return cell(c, name, tab, i, c && c.id === s.id)
              })
              .join('') +
            '</div>'
          )
        })
        .join('')
    repaint()
    view.scrollLeft = left
    view.scrollTop = top
    target = active = -1
    clock(false)
  }
  function reveal(id) {
    const el = $('[data-clip="' + id + '"]', view)
    const box = view.getBoundingClientRect()
    if (el) {
      const r = el.getBoundingClientRect()
      const top = box.top + $('.mvBlockHeader', view).offsetHeight
      if (r.top < top) view.scrollTop += r.top - top - 4
      else if (r.bottom > box.bottom) view.scrollTop += r.bottom - box.bottom + 5
    }
    focusColumn(blockStart(s.p, s.time) / BLOCK)
  }
  function mark(i) {
    if (i === target) return
    highlight(target, 'mvLanding', false)
    target = i
    highlight(i, 'mvLanding', true)
  }
  function point(e, show = false) {
    const box = view.getBoundingClientRect()
    const x = e.clientX,
      y = e.clientY
    if (x < box.left || x >= box.right || y < box.top || y >= box.bottom) {
      if (show) mark(-1)
      return null
    }
    const label = $('.mvCornerLabel', view)?.getBoundingClientRect()
    if (!label || x < label.right) {
      if (show) mark(-1)
      return null
    }
    if (show && x > box.right - 15) view.scrollLeft += 12
    if (show && x < label.right + 12) view.scrollLeft -= 12
    const first = head(0).getBoundingClientRect()
    const step = head(1) ? head(1).getBoundingClientRect().left - first.left : first.width
    const i = clamp(Math.floor((x - first.left + 2) / step), 0, Math.max(0, blockCount(s.p) - 1))
    if (show) mark(i)
    const row = document.elementFromPoint(x, y)?.closest('[data-row]')?.dataset.row
    return { t: i * BLOCK, row }
  }
  function choose(el, keyboard = false) {
    const id = el.dataset.clip
    const i = +el.dataset.slot
    if (id) s.select(id, i * BLOCK + BLOCK / 2)
    else if (Number.isFinite(i) && length(s.p)) {
      const scene = scenes(s.p)[i]
      s.select(scene.id, scene.start + BLOCK / 2, false)
      focusColumn(i)
    }
    if (el.dataset.pick) {
      const row = el.closest('[data-row]')?.dataset.row
      s.shelf.tab(el.dataset.pick)
      if (Number.isFinite(i)) s.assetRow = row
    } else if (keyboard && (!id || !s.compact())) {
      const newButton = id ? $('[data-clip="' + id + '"]', view) : head(i)
      newButton?.focus({ preventScroll: true })
    }
  }
  view.addEventListener('click', (e) => {
    const el = e.target.closest('button')
    if (s.locked || !el || el.disabled || (el.dataset.clip && e.detail)) return
    choose(el, !e.detail)
  })
  view.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-clip]')
    if (!el || e.button !== 0 || !e.isPrimary || s.locked) return
    e.preventDefault()
    s.stop()
    let moved = false
    const c = item(s.p, el.dataset.clip)
    const badge = document.createElement('div')
    badge.className = 'mvGhost'
    badge.setAttribute('aria-hidden', 'true')
    badge.innerHTML = (isScene(c) ? icon('Layers3') : soundPicture(c.art) || icon(kindIcon(c.kind))) + '<b></b>'
    function move(q) {
      if (!moved && Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 7) return
      if (!moved) {
        moved = true
        dragRow = isScene(c) ? null : c.row
        el.classList.add('mvFloating')
        document.body.append(badge)
      }
      const target = point(q, true)
      badge.classList.toggle('mvHover', !!target)
      $('b', badge).textContent = target ? '第 ' + (1 + target.t / BLOCK) + ' 格' : '放回原位'
      badge.style.transform =
        'translate(' + clamp(q.clientX - 60, 4, innerWidth - 145) + 'px,' + Math.max(0, q.clientY - 66) + 'px)'
    }
    drag(
      e,
      move,
      (q, ok) => {
        const spot = ok && moved && point(q)
        el.classList.remove('mvFloating')
        badge.remove()
        mark(-1)
        dragRow = null
        if (!ok || !s.p.easy || item(s.p, c.id) !== c) return
        if (!moved) return choose(el)
        if (!spot || spot.t === c.start) return
        s.commit(() => {
          moveBlock(s.p, c, spot.t)
          s.id = c.id
          s.time = spot.t + BLOCK / 2
        })
        reveal(s.id)
      },
      view,
    )
  })
  function repaint() {
    for (const b of $$('[data-clip] canvas', view)) {
      const c = item(s.p, b.parentElement.dataset.clip)
      if (c) thumb(b, c, s.media)
    }
  }
  return { render, repaint, clock, reveal, point, clearDrop: () => mark(-1) }
}
