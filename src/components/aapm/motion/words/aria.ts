/** Text for screen readers only. Styled inline, so it is out of sight on pages without Tailwind or the words' own CSS. */
export function spoken(text = '', live = false): HTMLSpanElement {
  const span = document.createElement('span')
  span.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
  if (live)
    span.setAttribute('role', 'status')
  span.textContent = text
  return span
}
