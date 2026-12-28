// Count the same UTF-16 units as the native maxlength, including pasted text.
// Do not rewrite the input while an IME is composing.
export function showLimit(input, id) {
  const meter = document.createElement('small')
  meter.className = 'pLimit'
  meter.id = id
  const label = input.closest('label')
  const heading = label.querySelector('.pFieldName') || label
  heading.append(meter)
  input.setAttribute('aria-describedby', id)
  const update = () => {
    const full = input.value.length >= input.maxLength
    meter.textContent = (full ? '已達上限 ' : '') + input.value.length + ' / ' + input.maxLength
    meter.classList.toggle('pFull', full)
  }
  input.addEventListener('input', update)
  update()
  return update
}
