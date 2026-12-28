// icons: VolumeX
import { $, $$, on, btn, icon, tell, pngFile } from './dom.js'
import { getActor } from '../../first-five/src/stage.js'
import { stageFrame } from './playhouse.js'
import { director, compareTakes } from './camera-room.js'
import { demoGlass, editPass, lensName } from './dolly.js'
import { playroom } from './small-stage.js'
import { mountMovie } from './movie/app.js'
import { addScreenTest } from './puppet-experiment.js'
export function extend(lab) {
  const api = lab.booth(),
    refs = new Map()
  const ids = new WeakMap()
  let trace = false,
    serial = 0
  const token = (s) => {
    if (!ids.has(s)) ids.set(s, ++serial)
    return ids.get(s)
  }
  const kids = playroom(api)
  const row = document.createElement('div')
  row.className = 'filming'
  row.innerHTML =
    btn('direct', '鏡頭', 'Camera', 'ghost') +
    btn('trackEdit', '動作線', 'Waypoints', 'ghost') +
    btn('take', '保留 A', 'Bookmark', 'ghost') +
    `<span>排練台 · 拖動紙偶</span>`
  $('.playarea').append(row)
  const deck = document.createElement('div')
  deck.className = 'tracePanel'
  deck.innerHTML = `<div class="wline">${btn('jumpBack', '退半秒', 'ChevronLeft', 'only ghost')}<b></b>${btn('jumpNext', '前進半秒', 'ChevronRight', 'only ghost')}</div><small>影子顯示前後半秒的位置。拖動紙偶後，動作會在前後 0.65 秒內漸變。</small>`
  row.after(deck)
  deck.hidden = true
  const buttons = {
    direct: $('[data-w=direct]', row),
    hold: $('[data-w=take]', row),
    edit: $('[data-w=trackEdit]', row),
  }
  function label(b, s) {
    $('span', b).textContent = s
    b.setAttribute('aria-label', s)
  }
  const update = () => {
    kids.update()
    const { shot: s, index, t } = api.here()
    label(buttons.direct, '鏡頭 · ' + lensName[s.lens?.mode || 'wide'])
    const key = token(s)
    if (refs.has(key) && !refs.get(key).data.tracks.every((tr) => getActor(tr.actor))) refs.delete(key)
    label(buttons.hold, refs.has(key) ? '對照 A / B' : '保留 A')
    buttons.hold.setAttribute('aria-pressed', String(refs.has(key)))
    buttons.edit.setAttribute('aria-pressed', String(trace))
    deck.hidden = !trace
    $('b', deck).textContent = t.toFixed(1) + ' 秒'
  }
  function stage(c, s, p, active, grip, caption, t) {
    const onStage = c.id === 'stage'
    const { busy } = api.here()
    if (onStage && kids.paint(s, p, active, grip, caption, t)) return
    stageFrame(c, s, p, active, grip, caption, t, onStage && trace && !busy)
    if (onStage && trace && !busy) $('b', deck).textContent = t.toFixed(1) + ' 秒'
  }
  function store() {
    const { index, shot } = api.here()
    refs.set(token(shot), { data: structuredClone(shot) })
    update()
    tell('已保留第 ' + (index + 1) + ' 幕 A 版。改一次演出，再對照 A / B。只暫存到關閉頁面。')
  }
  function swap(slot) {
    const key = token(api.here().shot),
      temp = structuredClone(api.here().shot)
    if (!api.exchange(refs.get(key).data, slot)) {
      tell('角色已經改動，請再保留一次演出。')
      return false
    }
    refs.set(key, { data: temp })
    update()
    tell('已換入 A 版。可以再次比較，或匯出目前的演出。')
    return true
  }
  const hold = () => {
    const key = token(api.here().shot),
      old = refs.get(key)
    if (!old) return store()
    compareTakes(api, old, swap, () => {
      refs.delete(key)
      update()
    })
  }
  on(
    {
      trackEdit: () => {
        trace = !trace
        api.repaint()
        update()
      },
      take: hold,
      direct: () => director(api),
    },
    row,
  )
  on({ jumpBack: () => api.inspect(api.here().t - 0.5), jumpNext: () => api.inspect(api.here().t + 0.5) }, deck)
  api.attach({
    identities: (f) => f.shots.map(token),
    restore: (f, t) => f.shots.forEach((s, i) => ids.set(s, t[i])),
    paint: stage,
    refresh: update,
    stageReady: launch,
    resume: () => document.body.classList.contains('mvEdit') ? movie.resume() : kids.resume(),
    decorate: demoGlass,
    png: pngFile,
    reset: () => {
      trace = false
      refs.clear()
      kids.reset()
    },
    edit: (...args) => trace && editPass(...args),
  })
  const movie = mountMovie(api)
  // The classroom toolbar owns its shadow-root key events. The host can
  // forward a history request while a command button has focus.
  window.addEventListener('dd365:puppet-history', e => {
    if ($('dialog[open]') || !api.here().ready || api.here().busy) return
    e.preventDefault()
    const redo = e.detail?.redo === true
    if (document.body.classList.contains('mvEdit')) movie.history(redo)
    else api.kidUndo(redo)?.catch?.(() => tell('未能復原這次修改，請再試一次。'))
  })
  addScreenTest(api)
  async function launch() {
    const code = location.hash.slice(1).toUpperCase()
    const original = /^P0[1-3]$/.test(code)
    const returning = document.body.classList.contains('mvEdit') && code === 'P03' && api.here().index >= 3
    movie.show(!original)
    if (original && !returning && await api.prepareStage() && code === location.hash.slice(1).toUpperCase()) {
      api.choose(+code[2] - 1)
    }
  }
  window.addEventListener('hashchange', launch)
  launch()
  return {
    getCode: () => (api.here().index < 3 ? 'P0' + (api.here().index + 1) : ''),
    leave: () => {
      movie.stop()
      api.stop()
    },
  }
}
