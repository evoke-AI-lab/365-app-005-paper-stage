import { $, $$, icon, tell, panel, btn, esc } from '../dom.js'
import { button, events, activeAttr, kindIcon, clockName } from './ui.js'
import { swatches } from './drawing.js'
import { showLimit } from '../../../first-five/src/puppet-fields.js'
import { thumb, cards } from './renderer.js'
import { waveform } from './media.js'
import { soundPicture } from './sound-art.js'
import { moveBlock, blockCount } from './blocks.js'
import {
  BLOCK,
  playLength,
  motions,
  transitions,
  canOverlay,
  hasTime,
  atTime,
  isScene,
  isAudio,
  item,
  sec,
  moveRow,
  lane,
  place,
  trim,
  addRow,
  scenes,
  reorderScene,
  pose,
  end,
  MIN,
  LIMIT,
  defaultRows,
  inRow,
} from './model.js'

const presets = {
  still: 'CircleDot',
  leap: 'Rabbit',
  float: 'CloudMoon',
  spin: 'RotateCw',
  shake: 'Sparkles',
  pop: 'Sparkle',
  roll: 'MoveRight',
  wave: 'Hand',
}
const range = (field, name, n, min, max, scale = 1, suffix = '') =>
  '<label class="mvRange"><span>' +
  name +
  '<output>' +
  Math.round(n * scale) +
  suffix +
  '</output></span><input aria-label="' +
  name +
  '" type="range" min="' +
  min +
  '" max="' +
  max +
  '" data-field="' +
  field +
  '" value="' +
  Math.round(n * scale) +
  '" data-scale="' +
  scale +
  '" data-unit="' +
  suffix +
  '"></label>'
const editButtons = () =>
  '<div class="mvTwo mvInspectorActions">' +
  button('duplicate', '複製', 'Copy') +
  button('delete', '刪除', 'Trash2') +
  '</div>'
const rowText = (c) =>
  c.kind === 'text'
    ? '文字'
    : c.kind === 'actor'
      ? '紙偶'
      : c.kind === 'drawing'
        ? '圖畫'
        : c.kind === 'video'
          ? '影片'
          : isScene(c)
            ? '場景'
            : isAudio(c)
              ? '聲音'
              : '貼紙'
export function inspector(s, host, updateDirty) {
  let before = null,
    showMore = false,
    lastId
  function render() {
    const c = s.selected()
    const top = lastId === c?.id ? host.scrollTop : 0
    if (lastId !== c?.id) showMore = false
    lastId = c?.id
    let contents = ''
    if (!c) {
      host.innerHTML =
        '<div class="mvPaneHead"><h2>開始創作</h2>' +
        button('closePane', '關閉', 'X', 'mvIcon mvSmallOnly') +
        '</div>' +
        '<p class="mvTip">選擇場景，再畫一個主角。按「播放」看看效果。</p>' +
        button('showSets', '選場景', 'Image', 'mvAccent') +
        button('draw', '畫角色', 'PencilLine', 'mvSoft') +
        button('import', '匯入影片', 'Upload', 'mvSoft')
      return
    }
    if (c.kind === 'text') {
      contents +=
        '<label class="mvMessage"><span class="pFieldName">文字內容</span><textarea maxlength="110" rows="2" aria-label="文字內容">' +
        esc(c.text) +
        '</textarea></label>' +
        '<div class="mvTextFormats">' +
        cards.map((t) => button('style', t.name, '', '', t.style, activeAttr(c.style === t.style))).join('') +
        '</div><div class="mvInks">' +
        swatches(c.color) +
        '</div>'
    }
    if (c.kind === 'drawing') contents += button('redraw', '修改圖畫', 'PenLine', 'mvSoft')
    if (isScene(c)) {
      const list = scenes(s.p),
        i = list.indexOf(c)
      contents +=
        '<h3>第 ' +
        (i + 1) +
        (s.p.easy ? ' 格' : ' 幕') +
        '</h3><div class="mvTwo">' +
        button('earlier', '向前移', 'ArrowLeft', '', i - 1, !i ? 'disabled' : '') +
        button('later', '向後移', 'ArrowRight', '', i + 1, i === list.length - 1 ? 'disabled' : '') +
        '</div>' +
        button('showSets', '換場景', 'Image', 'mvSoft') +
        '<h3>轉場效果</h3><div class="mvTwo">' +
        Object.entries(transitions)
          .map(([v, title]) => button('transition', title, '', '', v, activeAttr(c.transition === v)))
          .join('') +
        '</div>'
      if (['video', 'image'].includes(c.kind))
        contents +=
          '<h3>取景</h3><div class="mvTwo">' +
          button('fitMedia', '填滿畫面', 'Crop', '', 'fill', activeAttr(c.fit !== 'fit')) +
          button('fitMedia', '完整顯示', 'Maximize2', '', 'fit', activeAttr(c.fit === 'fit')) +
          '</div>'
    } else if (canOverlay(c)) {
      contents +=
        '<h3>動作</h3><div class="mvMotions">' +
        Object.entries(presets)
          .map(([k, ic]) => button('move', motions[k], ic, '', k, activeAttr(c.motion === k)))
          .join('') +
        '</div>' +
        button(
          'path',
          c.motion === 'path' ? '重畫路線' : '畫路線',
          'Spline',
          'mvPath',
          '',
          activeAttr(s.path),
        ) +
        range('z', '大小', c.z, 13, 300, 100, '%') +
        '<div class="mvTwo">' +
        button('flip', '翻轉', 'FlipHorizontal2', '', '', activeAttr(c.flip)) +
        (s.p.easy
          ? button('center', '置中', 'LocateFixed')
          : button('more', '調整', 'SlidersHorizontal', '', '', activeAttr(showMore))) +
        '</div>' +
        (showMore && !s.p.easy
          ? '<div class="mvExtra">' +
            range('rot', '角度', c.rot, -180, 180, 1, '°') +
            range('alpha', '不透明度', c.alpha, 0, 100, 100, '%') +
            '<div class="mvTwo">' +
            button('raise', '移到前面', 'ArrowUp') +
            button('lower', '移到後面', 'ArrowDown') +
            '</div>' +
            range('x', '左右位置', c.x, -480, 1760) +
            range('y', '上下位置', c.y, -320, 1040) +
            button('center', '置中', 'LocateFixed', 'mvSoft') +
            '</div>'
          : '')
    }
    if (isAudio(c) || c.kind === 'video') {
      const a = s.media.metadata(c.art)
      if (a?.silent) contents += '<p class="mvTip">這段影片沒有可讀取的原聲。</p>'
      else {
        const preview = button('audition', '播放這一段', 'Play', 'mvSoft')
        if (s.p.easy) {
          contents +=
            c.kind === 'music' && blockCount(s.p) > 1
              ? '<div class="mvTwo mvScoreActions">' +
                preview +
                button('scoreAll', '全片用這首', 'Music2', 'mvAccent') +
                '</div>'
              : preview
        } else {
          contents +=
            '<h3>' +
            (isAudio(c) ? esc(a?.category || '聲音') : '影片原聲') +
            '</h3><canvas class="mvMeter" width="420" height="92"></canvas>' +
            preview
        }
        contents += range('volume', '音量', c.volume, 0, 150, 100, '%')
        if (!s.p.easy)
          contents += range(
            'fade',
            '淡入淡出',
            c.fade ?? 0.01,
            0,
            Math.min(3000, Math.round(c.len * 500)),
            1000,
            ' 毫秒',
          )
      }
    }
    if (s.p.easy) {
      if (!isScene(c) && blockCount(s.p) > 1)
        contents +=
          '<div class="mvTwo mvStepButtons">' +
          button('shiftBlock', '前一格', 'ArrowLeft', '', -1, !c.start ? 'disabled' : '') +
          button(
            'shiftBlock',
            '後一格',
            'ArrowRight',
            '',
            1,
            end(c) === blockCount(s.p) * BLOCK ? 'disabled' : '',
          ) +
          '</div>'
      contents +=
        '<div class="mvTwo mvInspectorActions">' +
        button('duplicate', '複製這格', 'Copy') +
        button('delete', isScene(c) ? '刪除這格' : '刪除', 'Trash2') +
        '</div>'
    } else contents += button('when', '時間及長度', 'Clock3', 'mvSoft') + editButtons()
    const title = clockName(c) || rowText(c)
    host.innerHTML =
      '<div class="mvSelected"><div class="mvPortrait">' +
      (isAudio(c)
        ? soundPicture(c.art) || icon(kindIcon(c.kind), 23)
        : '<canvas width="104" height="90"></canvas>') +
      '</div><div><h2' +
      (c.kind === 'text' || c.file ? ' data-learner-text' : '') +
      ' title="' +
      esc(title) +
      '">' +
      esc(title) +
      '</h2><small>' +
      (s.p.easy ? '第 ' + (1 + c.start / BLOCK) + ' 格' : rowText(c)) +
      ' · ' +
      c.len +
      ' 秒</small></div>' +
      button('closePane', '完成', 'Check', s.p.easy ? 'mvSoft mvSmallOnly' : 'mvIcon mvSmallOnly') +
      '</div>' +
      contents
    const text = $('.mvMessage textarea', host)
    if (text) showLimit(text, 'movieLineLimit')
    repaint()
    const audio = $('.mvMeter', host)
    if (audio && s.media.metadata(c.art)?.peaks)
      waveform(audio, s.media.metadata(c.art).peaks, c.cut / c.source, c.len / c.source)
    host.scrollTop = top
  }
  function startEdit() {
    if (before || s.locked) return
    s.stop()
    before = s.snapshot()
  }
  // Protect the live preview without making every keystroke an undo step.
  function hasPendingText() {
    if (!before) return false
    const c = s.selected()
    return c?.kind === 'text' && c.text !== item(before.p, c.id)?.text
  }
  function finishEdit() {
    if (!before) return
    const old = before
    before = null
    s.remember(old)
    s.timeline.render()
    s.paint()
  }
  host.addEventListener('input', (e) => {
    const input = e.target,
      c = s.selected()
    if (s.locked || !c) return
    startEdit()
    if (input.matches('textarea')) {
      c.text = input.value
      updateDirty()
      $('.mvSelected h2', host).textContent = c.text || '文字'
    }
    if (input.dataset.field) {
      c[input.dataset.field] = +input.value / +input.dataset.scale
      $('output', input.parentElement).textContent = input.value + input.dataset.unit
    }
    s.paint()
  })
  host.addEventListener('change', finishEdit)
  host.addEventListener('focusout', finishEdit)
  host.addEventListener('pointerup', (e) => {
    if (e.target.matches('input[type=range]')) finishEdit()
  })
  host.addEventListener('click', (e) => {
    const hue = e.target.closest('[data-hue]')?.dataset.hue
    if (hue)
      s.commit(() => {
        s.selected().color = hue
      })
  })
  function moveScene(i) {
    s.commit(() => {
      const c = s.p.easy ? moveBlock(s.p, s.selected(), i * BLOCK) : reorderScene(s.p, s.selected(), +i)
      s.time = sec(c.start + c.len / 2)
    })
    s.timeline.reveal(s.id)
  }
  function preset(m) {
    const c = s.selected(),
      orig = s.time
    s.commit(() => {
      c.motion = m
      delete c.path
      if (!hasTime(c)) {
        c.span = c.len
        c.cut = 0
      }
      s.time = c.start
    })
    if (m !== 'still')
      s.stage.playFrom(c.start, Math.min(end(c), c.start + 6), atTime(c, orig) ? orig : c.start + c.len / 2)
  }
  function layerStep(dir) {
    const c = s.selected(),
      p = s.p,
      j = p.rows.indexOf(lane(p, c.row))
    const dest = p.rows[j + dir]
    if (dest?.kind !== 'layer') return tell(dir < 0 ? '已在最前面。' : '已在最後面。')
    s.commit(() => {
      const id = addRow(p, 'layer', dir < 0 ? dest.id : p.rows[j + 2]?.id).id
      place(p, c, c.start, id)
      compactRows(p)
    })
  }
  events(
    host,
    {
      move: preset,
      flip: () =>
        s.commit(() => {
          const c = s.selected()
          c.flip = !c.flip
        }),
      more: () => {
        showMore = !showMore
        render()
      },
      style: (v) =>
        s.commit(() => {
          const c = s.selected()
          c.style = v
          c.color = cards.find((t) => t.style === v).color
        }),
      shiftBlock: (step) => {
        if (!s.p.easy) return
        s.commit(() => {
          const c = s.selected()
          moveBlock(s.p, c, c.start + step * BLOCK)
          s.time = c.start + BLOCK / 2
        })
        s.timeline.reveal(s.id)
      },
      earlier: moveScene,
      later: moveScene,
      transition: (v) => {
        const c = s.selected()
        s.commit(() => {
          c.transition = v
          s.time = c.start
        })
        s.stage.playFrom(c.start, Math.min(end(c), c.start + 2), c.start + c.len / 2)
      },
      fitMedia: (v) =>
        s.commit(() => {
          s.selected().fit = v
        }),
      audition: () => {
        const c = s.selected()
        s.playing ? s.stop() : s.stage.playFrom(c.start, c.start + playLength(c), s.time)
      },
      raise: () => layerStep(-1),
      lower: () => layerStep(1),
      center: () =>
        s.commit(() => {
          const c = s.selected(),
            p = pose(c, s.time)
          c.x += 640 - p.x
          c.y += 360 - p.y
        }),
      redraw: () => s.draw(s.selected()),
    },
    tell,
  )
  function repaint() {
    const portrait = $('.mvPortrait canvas', host), c = s.selected()
    if (portrait && c) thumb(portrait, c, s.media)
  }
  return { render, repaint, finishEdit, hasPendingText }
}
export function compactRows(p) {
  const keep = defaultRows().map((r) => r.id)
  p.rows = p.rows.filter((r) => keep.includes(r.id) || p.clips.some((c) => c.row === r.id))
}
export function layerMenu(s, id) {
  const p = s.p,
    r = lane(p, id),
    idx = p.rows.indexOf(r),
    used = inRow(p, id).length
  const fixed = defaultRows().some((b) => b.id === id)
  const d = panel(
    r.name + '圖層',
    '<div class="mvList">' +
      (r.kind !== 'scene'
        ? btn('layerUp', '上移一層', 'ArrowUp', '', '', p.rows[idx - 1]?.kind === r.kind ? '' : 'disabled') +
          btn('layerDown', '下移一層', 'ArrowDown', '', '', p.rows[idx + 1]?.kind === r.kind ? '' : 'disabled')
        : '') +
      btn('layerSwitch', r.off ? '開啟圖層' : '關閉圖層', r.off ? 'Eye' : 'EyeOff') +
      btn('layerAdd', r.kind === 'sound' ? '新增聲軌' : '新增圖層', 'Plus') +
      (!fixed && !used ? btn('layerRemove', '移除空白圖層', 'Trash2') : '') +
      '</div><p class="wminor">上方的圖層會遮蓋下方的圖層。關閉圖層後，匯出時也會略過這一層。</p>',
    'mvDialog',
  )
  const route = {
    layerUp: () => moveRow(p, id, p.rows[idx - 1].id),
    layerDown: () => moveRow(p, id, p.rows[idx + 1].id),
    layerSwitch: () => {
      r.off = !r.off
    },
    layerAdd: () => addRow(p, r.kind === 'sound' ? 'sound' : 'layer', id),
    layerRemove: () => p.rows.splice(idx, 1),
  }
  d.addEventListener('click', (e) => {
    const k = e.target.closest('[data-w]')?.dataset.w
    if (Object.hasOwn(route, k)) {
      d.close()
      s.commit(route[k])
    }
  })
}
export function timing(s) {
  const c = s.selected()
  if (!c) return
  const field = (k, name, n, max, min = 0, disabled = false) =>
    '<label>' +
    name +
    '<input type="number" value="' +
    n +
    '" data-t="' +
    k +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step=".01" inputmode="decimal" ' +
    (disabled ? 'disabled' : '') +
    '></label>'
  const d = panel(
    '時間及長度',
    '<p class="mvClipName">' +
      esc(clockName(c)) +
      '</p><div class="mvTimes">' +
      field('start', '開始時間（秒）', c.start, LIMIT, 0, isScene(c)) +
      field('len', '長度（秒）', playLength(c), LIMIT, MIN) +
      (hasTime(c) ? field('cut', '從原檔第幾秒開始？', c.cut, c.source - MIN) : '') +
      '</div><p class="wminor">' +
      (isScene(c) ? '畫面會順序相連。要改次序，請在時間軸拖動整幕。' : '時間重疊時，片段會放在另一層。') +
      (hasTime(c) ? ' 原檔長 ' + c.source + ' 秒。' : '') +
      '</p><p role="alert"></p>',
    'mvDialog',
    btn('mvDone', '套用', 'Check', 'fill'),
  )
  function apply() {
    const n = (k) => sec(+($('[data-t=' + k + ']', d)?.value || 0))
    const t = n('start'),
      len = n('len'),
      cut = n('cut')
    const alert = $('[role=alert]', d)
    if (t < 0) return (alert.textContent = '開始時間不能早於 0 秒。')
    if (cut < 0) return (alert.textContent = '原檔的開始時間不能早於 0 秒。')
    if (
      $$('input', d).some((x) => !x.value || !Number.isFinite(+x.value)) ||
      len < MIN ||
      t + len > LIMIT
    )
      return (alert.textContent = '最短 0.1 秒，整段影片最長 180 秒。')
    if (hasTime(c) && cut + len > c.source + 0.001)
      return (alert.textContent = '這一段超過了原檔的長度。請縮短片段。')
    d.close()
    s.commit(() => {
      if (hasTime(c)) {
        c.cut = cut
        delete c.playFor
      }
      if (isScene(c)) trim(s.p, c, 'right', t + len)
      else {
        c.len = len
        if (!hasTime(c) && c.cut === 0) c.span = len
        place(s.p, c, t)
      }
      s.time = sec(t + Math.min(0.5, len / 2))
    })
  }
  $('[data-w=mvDone]', d).onclick = apply
  d.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) apply()
  }
}
