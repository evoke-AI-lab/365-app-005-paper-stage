import { icon, esc } from '../dom.js'

export function button(key, name, ic = '', cls = '', v = '', attrs = '') {
  return (
    '<button type="button" data-m="' +
    key +
    '" data-val="' +
    esc(v) +
    '" aria-label="' +
    esc(name) +
    '" title="' +
    esc(name) +
    '" class="mvBtn ' +
    cls +
    '" ' +
    attrs +
    '>' +
    icon(ic, 19) +
    '<span>' +
    esc(name) +
    '</span></button>'
  )
}
export function relabel(b, name, ic) {
  b.setAttribute('aria-label', name)
  b.title = name
  b.innerHTML = icon(ic, 19) + '<span>' + esc(name) + '</span>'
}
export function drag(e, onMove, onEnd, target = e.currentTarget) {
  const id = e.pointerId
  // These gestures already commit on pointerup, which can replace the
  // touched panel. Suppress the browser's compatibility click on the
  // newly exposed control. Ordinary buttons and keyboard clicks stay native.
  const contact = e.pointerType === 'touch' ? e.target : null
  const endTouch = (event) => {
    if (event.cancelable) event.preventDefault()
  }
  contact?.addEventListener('touchend', endTouch, { once: true, passive: false })
  target.setPointerCapture(id)
  const move = (ev) => {
    if (ev.pointerId === id) onMove(ev)
  }
  function finish(ev) {
    if (ev.pointerId !== id) return
    target.removeEventListener('pointermove', move)
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
      target.removeEventListener(name, finish)
    if (ev.type !== 'pointerup') contact?.removeEventListener('touchend', endTouch)
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
    onEnd(ev, ev.type === 'pointerup')
  }
  target.addEventListener('pointermove', move)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) target.addEventListener(name, finish)
}
export function events(target, handlers, onError) {
  target.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-m]')
    if (!el || el.disabled || !Object.hasOwn(handlers, el.dataset.m)) return
    try {
      await handlers[el.dataset.m](el.dataset.val, el, e)
    } catch (err) {
      onError(err.message || '未能完成，請再試。')
    }
  })
}
export const activeAttr = (on) => 'aria-pressed="' + !!on + '"'
export const clockName = (c) => (c.kind === 'text' ? c.text : c.name)
export const kindIcon = (kind) =>
  ({
    set: 'Image',
    color: 'Palette',
    image: 'Image',
    video: 'Film',
    actor: 'Drama',
    text: 'Type',
    sticker: 'Sticker',
    drawing: 'PencilLine',
    audio: 'AudioLines',
    voice: 'Mic',
    music: 'Music2',
    fx: 'AudioLines',
  })[kind]
