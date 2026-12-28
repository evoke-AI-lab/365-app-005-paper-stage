import { confirmAction } from './ui.js'

// Drawings only live inside their dialog until they are added to the film.
// Keep the original canvas and its undo stack mounted during the decision.
export function protectDrawing(dialog, changed, label = '畫稿') {
  const pending = () => dialog.open && changed()
  const leave = (event) => {
    if (!pending()) return
    event.preventDefault()
    event.returnValue = ''
  }
  window.addEventListener('beforeunload', leave)
  dialog.addEventListener('close', () => window.removeEventListener('beforeunload', leave), { once: true })
  let deciding = false
  const cancel = async (event) => {
    if (!pending()) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (deciding) return
    deciding = true
    try {
      if (await confirmAction('捨棄' + label + '？', '這次的' + label + '還未套用。按「取消」可繼續編輯。', '捨棄', true)) {
        dialog.close()
      }
    } finally {
      deciding = false
    }
  }
  dialog.addEventListener('cancel', cancel)
  dialog.addEventListener('click', (event) => {
    if (event.target.closest?.('[data-do=close], [data-w=wDismiss]')) return cancel(event)
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientY < rect.top || event.clientX > rect.right || event.clientY > rect.bottom) {
      cancel(event)
    }
  }, true)
}
