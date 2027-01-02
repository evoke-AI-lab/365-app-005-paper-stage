import { keeps, keptChanged, isKept, onKept } from '../../../kept.mjs'
import { activityText } from '../../../../lib/i18n.ts'
import { $, tell, panel, esc, dl, pngFile, icon, confirmBox } from '../dom.js'
import { button, events, relabel } from './ui.js'
import { showLimit } from '../../../first-five/src/puppet-fields.js'
import {
  item,
  empty,
  BLOCK,
  isScene,
  clamp,
  sec,
  length,
  split,
  copyClip,
  removeClip,
  addRow,
  scenes,
  canOverlay,
  atTime,
} from './model.js'
import { mediaStore, library } from './media.js'
import { pack, validateMovie } from './project.js'
import { exportMovie, filename } from './export.js'
import { readyArt } from './renderer.js'
import { stage } from './stage.js'
import { timeline } from './timeline.js'
import { inspector, compactRows, layerMenu, timing } from './inspector.js'
import { shelf } from './shelf.js'
import { insertions } from './insert.js'
import { examples } from './examples.js'
import { asBlocks, onGrid, blockStart, duplicateBlock, deleteBlock, fillScore } from './blocks.js'
import { readySounds } from './sound-art.js'

const compact = () => matchMedia('(max-width: 990px)').matches
const quickStart = [
  ['PawPrint', '把角色放上畫面', '選擇角色，或按「畫筆」自己畫。拖動角色可移動位置，拉動角落可改變大小。'],
  [
    'Spline',
    '讓角色動起來',
    '點選角色，試試「跳高」，或按「畫路線」在畫面上畫一條線。放手後，角色就會沿線移動。',
  ],
  [
    'Layers3',
    '在時間軸講故事',
    '左右拖動片段，決定它何時出現。拉動兩端可改變長度。拖動左邊的圖層名稱，決定誰在前面。',
  ],
  [
    'Music2',
    '加上聲音',
    '按小三角形試聽。按名稱加入聲音，或按住右邊的圓點拖到時間軸。選擇「音效」還可以錄旁白。',
  ],
  ['Film', '帶走作品', '「儲存」會下載可以再修改的電影作品檔。「匯出」會把畫面和聲音製成影片。'],
]
const easyStart = [
  ['LayoutGrid', '一格拍 4 秒', '點格子上面的數字。每一格可以放場景、角色、對白和聲音。三格就是 12 秒。'],
  [
    'PawPrint',
    '放入主角',
    '按「角色」選一位朋友，或用「畫筆」畫一個。把主角拖到喜歡的位置，按「畫路線」讓它動起來。',
  ],
  ['Music2', '看圖選聲音', '按小三角形試聽，點圖片放進這一格。選好音樂後，按「全片用這首」讓它接着播。'],
  ['Copy', '接着拍', '按「加一格」拍下一幕，或複製整格再修改。拖動場景，角色、對白和聲音會一起搬家。'],
  ['Film', '看電影', '按「播放這格」看 4 秒，或從頭播放整部電影。「儲存」留住電影作品檔，「匯出」製成影片。'],
]
function guide(easy) {
  panel(
    easy ? '簡易模式 · 每格 4 秒' : '第一次拍電影',
    '<ol class="mvGuideList">' +
      (easy ? easyStart : quickStart)
        .map(
          ([ic, name, text], i) =>
            '<li><span>' +
            icon(ic, 23) +
            '</span><div><b>' +
            (i + 1) +
            '　' +
            name +
            '</b><p>' +
            text +
            '</p></div></li>',
        )
        .join('') +
      '</ol><p class="wminor">鍵盤可以用空白鍵播放，方向鍵移動角色，⌘ / Ctrl + Z 復原。所有剪接都在這部裝置完成，關閉前記得儲存。</p>',
    'mvDialog',
  )
}
function commandBar() {
  return (
    button('file', '檔案', 'FolderOpen', 'mvSoft') +
    button('undo', '復原', 'Undo2', 'mvIcon') +
    button('redo', '重做', 'Redo2', 'mvIcon') +
    '<label class="mvTitle"><input aria-label="影片名稱" maxlength="60" placeholder="我的小電影">' +
    icon('Pencil', 15) +
    '</label>' +
    button('toLegacy', '三步拍戲', 'Drama', 'mvLegacy') +
    button('bringStory','帶入故事','Layers3','mvSoft') +
    button('help', '教學', 'CircleHelp', 'mvIcon') +
    button('save', '儲存', 'Save', 'mvSoft') +
    button('export', '匯出', 'Film', 'mvAccent')
  )
}
function chooseExample(s) {
  s.stop()
  const options = examples(library, s.p.easy)
  const modal = panel(
    '試玩範例',
    options
      .map(
        ({ key, film, tip }) =>
          '<button class="mvExample" type="button" data-example="' +
          key +
          '" aria-label="' +
          esc(film.name) +
          '">' +
          '<canvas width="432" height="243" aria-hidden="true"></canvas>' +
          '<span><b>' +
          esc(film.name) +
          '</b><small>' +
          length(film) +
          ' 秒</small><span>' +
          esc(tip) +
          '</span></span></button>',
      )
      .join('') + '<p class="wminor">每一格都可以修改。想回到原本的影片，按「復原」就可以了。</p>',
    'mvDialog mvExamples',
  )
  for (const { key, film, at } of options) {
    const el = $('[data-example="' + key + '"]', modal)
    s.stage.render($('canvas', el), film, at)
    el.onclick = async () => {
      if (!(await s.canReplace('試玩範例'))) return
      modal.close()
      s.reset(film)
      s.shelf.tab('props')
      s.openPane('')
    }
  }
}
function fileDialog(s, actions) {
  s.stop()
  const d = panel(
    '我的電影',
    '<label class="mvName"><span class="pFieldName">影片名稱</span><input aria-label="影片名稱" maxlength="60" value="' +
      esc(s.p.name) +
      '" placeholder="我的小電影"></label>' +
      '<div class="mvList">' +
      button('save', '儲存電影作品檔', 'Save') +
      button('open', '開啟電影作品檔', 'FolderOpen') +
      button('new', '空白影片', 'FilePlus2') +
      button('demo', '試玩範例', 'Popcorn') +
      button('import', '匯入相片或影片', 'ImagePlus') +
      button('still', '儲存這一格', 'ImageDown') +
      button('toLegacy', '三步拍戲', 'Drama') +
      button('story', '帶入紙偶故事', 'Layers3') +
      button('help', '第一次拍電影', 'CircleHelp') +
      button('export', '匯出影片', 'Film', 'mvAccent') +
      '</div>' +
      '<p class="wminor">電影作品檔只會保留時間軸用過的素材。開新影片或帶入故事後，可以按「復原」返回。紙偶故事的鏡頭和關節細節保留在原本的片場。</p>',
    'mvDialog',
  )
  const input = $('input', d)
  showLimit(input, 'movieNameLimit')
  function syncActions() {
    input.disabled = !s.ready
    for (const action of d.querySelectorAll('[data-m]')) {
      const name = action.dataset.m
      const needsFrames = name === 'still' || name === 'export'
      action.disabled = (name !== 'open' && !s.ready) || (needsFrames && !length(s.p))
    }
  }
  syncActions()
  if (!s.ready) {
    // The stage retry button sits behind this modal. Let a failed asset load
    // recover in place while keeping Open available for local projects.
    const retry = document.createElement('button')
    retry.type = 'button'
    retry.className = 'mvBtn mvAccent'
    retry.dataset.retryArt = ''
    retry.textContent = '重新載入素材'
    input.closest('label').after(retry)
    retry.onclick = async () => {
      retry.disabled = true
      const ready = await s.prepare()
      if (!d.open) return
      syncActions()
      if (ready) {
        retry.remove()
        input.focus()
      } else {
        retry.disabled = false
        tell('未能載入素材，請再試一次。')
      }
    }
  }
  input.onchange = () => s.rename(input.value)
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      input.blur()
      d.close()
    }
  }
  events(
    d,
    Object.fromEntries(
      Object.entries(actions).map(([k, fn]) => [
        k,
        () => {
          input.blur()
          d.close()
          return fn()
        },
      ]),
    ),
    tell,
  )
}
import {downloadReceipt} from '../../../first-five/src/download-receipt.js'
export function mountMovie(api) {
  const movieReceipt=downloadReceipt('movie')
  let lastRevision='0/0'
  const p = examples(library, true)[0].film
  // Localise the supplied example once. Loaded and edited captions are content.
  if (document.documentElement.lang === 'en') {
    p.name = activityText('en', p.name)
    for (const clip of p.clips) if (clip.kind === 'text') {
      clip.name = clip.text = activityText('en', clip.text)
    }
  }
  const old = $('.puppetdesk'),
    host = document.createElement('section'),
    bar = document.createElement('div')
  host.className = 'mvStudio'
  host.setAttribute('aria-label', '動畫剪接室')
  host.hidden = bar.hidden = true
  bar.className = 'mvCommands'
  bar.innerHTML = commandBar()
  $('.mastname').after(bar)
  old.after(host)
  $('.pSwitch').insertAdjacentHTML('afterbegin', button('toMovie', '剪接室', 'Film', 'mvReturn'))
  host.innerHTML =
    '<nav class="mvTabs" aria-label="選擇素材"></nav><aside class="mvShelf" aria-label="素材"></aside>' +
    '<div class="mvViewer"></div><aside class="mvInspector" aria-label="編輯片段"></aside>' +
    '<section class="mvTimeline" aria-label="剪接時間軸"></section>'
  const s = {
    p,
    host,
    time: 1.8,
    id: p.clips.find((c) => c.row === 'prop').id,
    active: false,
    ready: false,
    path: false,
    big: false,
    locked: false,
    playing: false,
    compact,
  }
  const undo = [],
    redo = []
  let dirty = false,
    preparing,
    rev = 0,
    version = 0,
    saved = 0
  s.selected = () => item(s.p, s.id)
  s.media = mediaStore(() => s.stage?.queue())
  s.stage = stage(s, $('.mvViewer', host))
  s.stop = s.stage.stop
  s.paint = s.stage.paint
  s.seek = s.stage.seek
  s.timeline = timeline(s, $('.mvTimeline', host))
  s.inspector = inspector(s, $('.mvInspector', host), updateDirty)
  s.shelf = shelf(s, $('.mvShelf', host))
  s.layerMenu = (id) => layerMenu(s, id)
  $('.mvEditActions', host).insertAdjacentHTML(
    'afterbegin',
    button('edit', '編輯', 'SlidersHorizontal', 'mvSmallOnly'),
  )
  const title = $('.mvTitle input', bar)
  const titleLimit = showLimit(title, 'movieTitleLimit')
  s.openPane = (which) => {
    host.dataset.pane = which
    if (which !== 'assets') {
      s.assetRow = null
      s.stopAudition()
    }
  }
  const update = () => {
    for (const [name, enabled] of Object.entries({
      undo: undo.length, redo: redo.length, export: length(s.p), save: true, bringStory: true,
    })) $('[data-m=' + name + ']', bar).disabled = !s.ready || s.locked || !enabled
    title.value = s.p.name
    titleLimit()
    updateDirty()
  }
  function updateDirty() {
    const pending = s.inspector.hasPendingText()
    dirty = version !== saved || pending
    const revision = version + '/' + saved + (pending ? '/draft' : '')
    if (lastRevision !== revision) {
      lastRevision = revision
      movieReceipt.change(dirty)
    }
    bar.classList.toggle('mvDirty', dirty && !isKept())
    $('[data-m=save]', bar).title = dirty && !isKept() ? '儲存最新修改' : '儲存電影作品檔'
  }
  s.refresh = () => {
    s.assetRow = null
    s.stage.resetPause()
    update()
    const changed = host.classList.contains('mvEasy') !== !!s.p.easy
    host.classList.toggle('mvEasy', !!s.p.easy)
    if (changed && s.ready) s.shelf.drawShelf()
    if (!s.ready || !s.active) return
    s.time = clamp(s.time, 0, length(s.p))
    s.timeline.render()
    s.inspector.render()
    s.paint()
    s.shelf.refreshFiles()
  }
  s.collect = () => s.media.clean([s.p, ...[...undo, ...redo].map((state) => state.p)])
  s.lock = (v) => {
    s.locked = host.inert = bar.inert = v
    host.setAttribute('aria-busy', v)
    update()
  }
  s.canReplace = async (label, detail = '') => {
    s.stop()
    s.inspector.finishEdit()
    const message = detail + (dirty ? '目前的電影還未儲存。繼續會取代這部電影。想先儲存，請按「取消」。' : '')
    return !message || confirmBox(label + '？', message, label)
  }
  s.snapshot = () => ({ p: structuredClone(s.p), id: s.id, time: s.time, version })
  s.remember = (before) => {
    if (JSON.stringify(before.p) === JSON.stringify(s.p)) return false
    undo.push(before)
    if (undo.length > 35) undo.shift()
    redo.length = 0
    version = ++rev
    keptChanged()
    s.collect()
    update()
    return true
  }
  function restore(a) {
    s.p = a.p
    s.id = a.id
    s.time = a.time
    version = a.version
    keptChanged()
    s.path = false
  }
  function history(from, to) {
    if (s.locked) return
    s.stop()
    s.inspector.finishEdit()
    if (!from.length) return
    to.push(s.snapshot())
    restore(from.pop())
    s.collect()
    if (!s.selected()) s.openPane('')
    s.refresh()
    s.timeline.reveal(s.id)
  }
  s.commit = (change) => {
    if (s.locked || !s.ready) return false
    s.stop()
    s.inspector.finishEdit()
    const before = s.snapshot()
    s.path = false
    try {
      change()
      if (s.p.easy && !onGrid(s.p)) throw Error('簡易模式的片段必須每格 4 秒。')
      s.remember(before)
      s.refresh()
      return true
    } catch (e) {
      restore(before)
      s.refresh()
      tell(e.message || '未能修改。請再試。')
      return false
    }
  }
  s.select = (id, t, inspect = true) => {
    s.stop()
    s.inspector.finishEdit()
    s.id = id
    s.path = false
    s.time = sec(t)
    s.refresh()
    if (inspect) s.openPane('edit')
  }
  s.reset = (film, clean = false) => {
    s.stop()
    s.inspector.finishEdit()
    const before = s.snapshot()
    s.p = film
    s.id = film.clips.find((c) => c.row === 'prop')?.id || scenes(film)[0]?.id || film.clips[0]?.id || ''
    const c = s.selected()
    s.time = c ? sec(c.start + c.len * 0.44) : 0
    s.path = false
    s.remember(before)
    if (clean) saved = version
    s.openPane('')
    s.refresh()
    s.timeline.setZoom(1)
    $('.mvScroll', host).scrollTop = 0
    s.timeline.reveal(s.id)
    s.shelf.drawShelf()
  }
  keeps('movie', {
    data: () => ({ name: s.p.name, clips: s.p.clips, rows: s.p.rows, easy: !!s.p.easy }),
    // The file reader accepts imported media only with matching binary files. Pass no files here.
    read: (value) => validateMovie(value, [], library),
    begun: () => dirty || s.inspector.hasPendingText(),
    put(value) {
      s.reset(value)
      undo.length = redo.length = 0
      s.collect()
      update()
    },
  })
  onKept(() => updateDirty())
  s.rename = (value) =>
    s.commit(() => {
      s.p.name = value.trim() || '我的小電影'
    })
  title.onchange = () => s.rename(title.value)
  title.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) title.blur()
  }
  const insert = insertions(s, api)
  function switchSize() {
    s.big = !s.big
    s.openPane('')
    host.classList.toggle('mvCinema', s.big)
    for (const child of host.children) if (!child.classList.contains('mvViewer')) child.inert = s.big
    relabel($('[data-m=big]', host), s.big ? '返回剪接室' : '放大預覽', s.big ? 'Shrink' : 'Expand')
    s.paint()
  }
  function changeSelected(fn) {
    s.stop()
    const c = s.selected()
    if (!c) return tell('請先在時間軸選取一個片段。')
    if (s.commit(() => fn(c))) s.timeline.reveal(s.id)
  }
  function remove(c) {
    if (s.p.easy && isScene(c)) {
      deleteBlock(s.p, c.start)
      s.time = Math.max(0, Math.min(c.start, length(s.p) - BLOCK) + BLOCK / 2)
    } else removeClip(s.p, c)
    compactRows(s.p)
    s.id = s.p.easy ? scenes(s.p).find((b) => b.start === blockStart(s.p, s.time))?.id || '' : ''
    s.openPane('')
  }
  async function mode(value) {
    const easy = value === 'easy'
    if (s.locked || !!s.p.easy === easy) return
    s.stop()
    s.inspector.finishEdit()
    s.path = false
    s.openPane('')
    if (easy && !onGrid(s.p)) {
      if (
        !(await confirmBox(
          '把影片排成每格 4 秒？',
          '場景會填滿整格，長片段會分開，聲音和對白會移到格子開頭。影片長度可能改變。可以用「復原」回到原來的剪接。',
          '排成 4 秒一格',
        ))
      )
        return
      if (
        !s.commit(() => {
          s.p = asBlocks(s.p)
          s.time = (s.selected()?.start ?? blockStart(s.p, s.time)) + BLOCK / 2
        })
      )
        return
    } else {
      if (easy) {
        s.p.easy = true
        if (s.selected()) s.time = s.selected().start + BLOCK / 2
      } else delete s.p.easy
      s.refresh()
    }
    s.timeline.setZoom(1)
    s.timeline.reveal(s.id)
  }
  const actions = {
    ...insert,
    mode,
    playBlock: () => {
      s.openPane('')
      if (s.playing) return s.stage.toggle()
      const start = blockStart(s.p, s.time)
      return s.stage.playFrom(start, start + BLOCK, start + BLOCK / 2)
    },
    scoreAll: () =>
      changeSelected((c) => {
        if (s.p.easy && c.kind === 'music') {
          fillScore(s.p, c)
          s.openPane('')
          tell('每格都用這首音樂了。')
        }
      }),
    closePane: () => s.openPane(''),
    edit: () => s.openPane('edit'),
    showSets: () => s.shelf.tab('sets'),
    start: () => {
      s.openPane('')
      s.stage.playFrom(0)
    },
    play: () => {
      s.openPane('')
      s.stage.toggle()
    },
    big: switchSize,
    sound: s.stage.toggleMute,
    path: () => {
      const c = s.selected()
      if (!canOverlay(c)) return
      s.stop()
      s.openPane('')
      s.path = !s.path
      if (!atTime(c, s.time)) s.time = c.start + c.len / 2
      s.paint()
      s.inspector.render()
    },
    cancelPath: () => {
      s.path = false
      s.paint()
      s.inspector.render()
    },
    split: () =>
      !s.p.easy &&
      changeSelected((c) => {
        s.id = split(s.p, c, s.time).id
      }),
    duplicate: () =>
      changeSelected((c) => {
        const copy = s.p.easy ? duplicateBlock(s.p, c) : copyClip(s.p, c)
        s.id = copy.id
        s.time = sec(copy.start + copy.len * 0.5)
      }),
    delete: async () => {
      s.stop()
      const c = s.selected()
      if (s.p.easy && isScene(c) && s.p.clips.some((b) => b !== c && b.start === c.start)) {
        s.stop()
        if (
          !(await confirmBox(
            '刪除第 ' + (c.start / BLOCK + 1) + ' 格？',
            '這一格的角色、文字和聲音也會一起刪除。可以按「復原」找回來。',
            '刪除這格',
          ))
        )
          return
      }
      changeSelected(remove)
    },
    addRow: () =>
      s.commit(() => {
        addRow(s.p, 'layer')
        $('.mvScroll', host).scrollTop = 0
      }),
    when: () => {
      s.stop()
      if (!s.p.easy) timing(s)
    },
    undo: () => history(undo, redo),
    redo: () => history(redo, undo),
    file: () => fileDialog(s, actions),
    help: () => {
      s.stop()
      guide(s.p.easy)
    },
    new: async () => {
      if (!(await s.canReplace('建立空白影片'))) return
      s.reset(s.p.easy ? asBlocks(empty()) : empty())
      s.shelf.tab('sets')
    },
    demo: () => chooseExample(s),
    bringStory: insert.story,
    toLegacy: () => {
      s.stop()
      location.hash = 'P0' + Math.min(3, api.here().index + 1)
    },
    toMovie: () => {
      api.stop()
      location.hash = 'movie'
    },
    save: () => {
      s.stop()
      s.inspector.finishEdit()
      dl(filename(s.p.name) + '.dd365', pack(s.p, s.media.pool, library))
      if(dirty){
        const requested=version
        movieReceipt.request(()=>{
          if(version===requested){saved=requested;update()}
        })
      }else tell('請在「下載項目」核對電影作品檔。')
    },
    still: async () => {
      if (!length(s.p)) return tell('請先加入場景或角色。')
      s.stop()
      const c = document.createElement('canvas')
      c.width = 1280
      c.height = 720
      await s.media.seek(s.p, s.time)
      s.stage.render(c, s.p, s.time)
      dl(filename(s.p.name) + '.png', await pngFile(c))
    },
    export: async () => {
      if (!length(s.p)) return tell('請先加入一個片段。')
      s.stop()
      s.inspector.finishEdit()
      s.path = false
      s.lock(true)
      try {
        await exportMovie(s.p, s.media, s.stage.render, () => {})
      } finally {
        s.lock(false)
        s.refresh()
      }
    },
  }
  events(host, actions, tell)
  events(bar, actions, tell)
  events($('.pSwitch'), { toMovie: actions.toMovie }, tell)
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !s.active ||
        s.locked ||
        e.isComposing ||
        $('dialog[open]') ||
        e.target.closest?.('input,textarea,select,[contenteditable]')
      )
        return
      const key = e.key.toLowerCase(),
        mod = e.metaKey || e.ctrlKey
      let action
      if (mod)
        action =
          key === 'z'
            ? e.shiftKey
              ? 'redo'
              : 'undo'
            : key === 'y'
              ? 'redo'
              : key === 's'
                ? 'save'
                : key === 'd'
                  ? 'duplicate'
                  : null
      else if (key === 'escape' && !document.body.classList.contains('wstage'))
        action = s.path ? 'cancelPath' : s.big ? 'big' : 'closePane'
      else if (key === ' ' && !e.target.closest?.('button')) action = 'play'
      else if (key === 'delete' || key === 'backspace') action = 'delete'
      else if (key === 's') action = 'split'
      else if (canOverlay(s.selected()) && /^arrow/.test(key)) {
        e.preventDefault()
        e.stopImmediatePropagation()
        const n = e.shiftKey ? 12 : 2
        changeSelected((c) => {
          c.x = clamp(c.x + (key === 'arrowleft' ? -n : key === 'arrowright' ? n : 0), -900, 2200)
          c.y = clamp(c.y + (key === 'arrowup' ? -n : key === 'arrowdown' ? n : 0), -500, 1320)
        })
        return
      }
      if (action) {
        e.preventDefault()
        e.stopImmediatePropagation()
        try {
          actions[action]()
        } catch (err) {
          tell(err.message)
        }
      }
    },
    true,
  )
  window.addEventListener('beforeunload', (e) => {
    if ((dirty && !isKept()) || s.inspector.hasPendingText() || (s.active && s.ready && [...document.querySelectorAll('.mvName input,.mvTitle input')].some(el=>el.value!==s.p.name))) {
      e.preventDefault()
      e.returnValue = ''
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && s.active && !s.locked) s.stop()
  })
  s.prepare = () => {
    if (s.ready) return Promise.resolve(true)
    if (preparing) return preparing
    preparing = load().finally(() => { preparing = null })
    return preparing
  }
  async function load() {
    $('.mvRetry', host)?.remove()
    s.lock(true)
    try {
      const retry = (run) => run().catch(() => run())
      const [stageReady] = await Promise.all([api.prepareStage(), retry(readyArt), retry(readySounds)])
      if (!stageReady) throw Error()
      s.ready = true
      s.shelf.drawShelf()
      s.refresh()
      return true
    } catch {
      s.ready = false
      const note = document.createElement('div')
      note.className = 'mvRetry'
      note.setAttribute('role', 'alert')
      note.innerHTML = '<p>未能載入素材，請再試一次。</p>' + button('retryArt', '重新載入素材', 'RotateCcw', 'mvAccent')
      $('button', note).onclick = s.prepare
      host.append(note)
      return false
    } finally {
      s.lock(false)
      if (s.ready && s.active) s.paint()
    }
  }
  function show(value) {
    s.active = value
    document.body.classList.toggle('mvEdit', value)
    old.hidden = value
    host.hidden = bar.hidden = !value
    if (!value) {
      s.stop()
      return
    }
    api.stop()
    if (s.ready) s.refresh()
    else s.prepare()
  }
  function resume() {
    if (!s.active || !s.ready || s.locked || s.playing) return
    s.paint()
    s.timeline.repaint()
    s.shelf.repaint()
    s.inspector.repaint()
  }
  $('.mvCanvas', host).addEventListener('contextrestored', resume)
  return { show, stop: s.stop, resume, history: redo => {
    if (s.active && s.ready && !s.locked) (redo ? actions.redo : actions.undo)()
  } }
}
