/**
 * Two marks a saved document leaves: the stamp that lands on it (LUNAS, DISETUJUI) and the slip that feeds out of a
 * slot with the summary of the transaction. Both play once, after the server has answered, and leave nothing running.
 */
import type { Playing } from '../play'

import { play } from '../play'

const landing = new WeakMap<HTMLElement, { run: Playing, ring: HTMLElement }>()

/**
 * The mark (`.mw-stamp`) lands: from 1.6 times its size and unseen to its place, at the tilt the class gives it, with
 * one short ring of ink spreading from its edge. 240 ms in all. Calm mode fades it in. The tilt is the `rotate`
 * property, so the landing never fights it.
 */
export function stamp(el: HTMLElement): Playing {
  const before = landing.get(el)
  before?.run.cancel()
  before?.ring.remove()
  const ring = document.createElement('span')
  ring.className = 'mw-stamp-ring'
  ring.setAttribute('aria-hidden', 'true')
  const run = play(el, [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: 'none' }], { duration: 240, calm: 'in' })
  el.append(ring)
  landing.set(el, { run, ring })
  // The ink spreads when the mark has touched the paper, not while it is still in the air.
  void play(ring, { opacity: [0.55, 0], transform: ['none', 'scale(1.14, 1.3)'] }, { duration: 150, delay: 90, fill: 'forwards' }).finished.then(() => {
    ring.remove()
    if (landing.get(el)?.ring === ring)
      landing.delete(el)
  })
  return run
}

const feeding = new WeakMap<HTMLElement, Playing>()

/**
 * The slip (`.mw-receipt`) feeds out of a slot at its top edge: the paper travels down at one speed while the slot
 * line stays where it is, as a printer does it. Longer slips take longer, never more than 420 ms. Calm mode fades.
 */
export function printReceipt(el: HTMLElement): Playing {
  feeding.get(el)?.cancel()
  const height = el.getBoundingClientRect().height
  // The sides and the foot stay open for the shadow. The top is the slot.
  const run = play(el, {
    transform: ['translateY(-100%)', 'none'],
    clipPath: ['inset(100% -2rem -2rem -2rem)', 'inset(0% -2rem -2rem -2rem)'],
  }, { duration: Math.round(Math.min(420, Math.max(220, 160 + height * 1.2))), ease: 'linear', calm: 'in' })
  feeding.set(el, run)
  void run.finished.then(() => feeding.get(el) === run && feeding.delete(el))
  return run
}
