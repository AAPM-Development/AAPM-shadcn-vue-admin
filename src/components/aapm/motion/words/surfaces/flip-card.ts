/**
 * Flip card: two faces of one thing, the summary in front and the detail behind. The turn itself is CSS (`.mw-flip`
 * and `data-mw-flipped`, see surfaces.css); this keeps the face that is turned away out of reach and the focus on the
 * face that shows.
 */
import { claim, keep } from './shared'

type Stop = () => void

/**
 * `card` holds `[data-mw-face="front"]` and `[data-mw-face="back"]`. A `[data-mw-flip]` button on either face turns
 * the card, and so does anything that sets or removes `data-mw-flipped` on it. The hidden face is `inert` and
 * `aria-hidden`; when the pressed button turns away, the focus moves to the button of the face that came round.
 */
export function flipCard(card: HTMLElement): Stop {
  claim(card, 'flip-card')
  const face = (name: 'front' | 'back') => card.querySelector<HTMLElement>(`[data-mw-face="${name}"]`)
  const shown = () => face(card.hasAttribute('data-mw-flipped') ? 'back' : 'front')
  const hidden = () => face(card.hasAttribute('data-mw-flipped') ? 'front' : 'back')

  function sync() {
    const away = hidden()
    const here = shown()
    // Read before the face goes inert: an inert face drops the focus on the page.
    const held = !!away && away.contains(document.activeElement)
    away?.toggleAttribute('inert', true)
    away?.setAttribute('aria-hidden', 'true')
    here?.removeAttribute('inert')
    here?.removeAttribute('aria-hidden')
    if (held)
      (here?.querySelector<HTMLElement>('[data-mw-flip]') ?? here?.querySelector<HTMLElement>('a[href], button, input, select, textarea, [tabindex]'))?.focus({ preventScroll: true })
  }
  const click = (e: MouseEvent) => {
    const button = (e.target as Element).closest('[data-mw-flip]')
    if (!button || !card.contains(button))
      return
    card.toggleAttribute('data-mw-flipped')
    sync()
  }
  const watch = new MutationObserver(sync)

  sync()
  card.addEventListener('click', click)
  watch.observe(card, { attributes: true, attributeFilter: ['data-mw-flipped'] })
  return keep(card, 'flip-card', () => {
    watch.disconnect()
    card.removeEventListener('click', click)
    for (const part of card.querySelectorAll('[data-mw-face]')) {
      part.removeAttribute('inert')
      part.removeAttribute('aria-hidden')
    }
  })
}
