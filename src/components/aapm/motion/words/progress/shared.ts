/** Small parts the words of this set share: what follows an element glides, and a loop rests while nobody can see it. */
import type { Playing } from '../play'

import { DURATION, play } from '../play'

type Stop = () => void

/** The siblings after an element: what stands under it and moves when its height changes. */
export function after(el: Element): HTMLElement[] {
  const out: HTMLElement[] = []
  for (let next = el.nextElementSibling; next; next = next.nextElementSibling) {
    if (next instanceof HTMLElement)
      out.push(next)
  }
  return out
}

export const topsOf = (els: HTMLElement[]): number[] => els.map(el => el.getBoundingClientRect().top)

/** FLIP for what follows: each element glides from where it stood (`before`) to where the layout has put it now. */
export function glide(els: HTMLElement[], before: number[]): Playing[] {
  return els.flatMap((el, i) => {
    const dy = before[i]! - el.getBoundingClientRect().top
    return Math.abs(dy) >= 0.5 ? [play(el, { transform: [`translateY(${dy}px)`, 'none'] }, { duration: DURATION.enter })] : []
  })
}

/**
 * For a state that loops while it lasts: `data-mw-paused` is on the element while it is off screen or the tab is
 * hidden (the CSS pauses the loop on it). Lets go by itself when the element has left the page.
 */
export function whileSeen(el: HTMLElement): Stop {
  let seen = true
  const view = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
        seen = !!entries.at(-1)?.isIntersecting
        apply()
      })
    : undefined
  function stop() {
    view?.disconnect()
    document.removeEventListener('visibilitychange', apply)
    el.removeAttribute('data-mw-paused')
  }
  function apply() {
    if (!el.isConnected)
      stop()
    else
      el.toggleAttribute('data-mw-paused', document.hidden || !seen)
  }
  view?.observe(el)
  document.addEventListener('visibilitychange', apply)
  return stop
}
