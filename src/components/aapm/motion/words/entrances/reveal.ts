import type { Playing } from '../play'

import { isCalm, play, staggerDelay } from '../play'
import { onSeen } from '../seen'

type Stop = () => void

/** Kept out of sight until it is seen, then `enter` plays. Undone completely by the returned stop. */
function entrance(el: HTMLElement, enter: () => Playing[]): Stop {
  let runs: Playing[] = []
  el.setAttribute('data-mw-wait', '')
  const forget = onSeen(el, () => {
    el.removeAttribute('data-mw-wait')
    runs = enter()
  })
  return () => {
    forget()
    el.removeAttribute('data-mw-wait')
    runs.forEach(run => run.cancel())
  }
}

/** One headline or picture comes into focus: from a soft blur, a little lower, to sharp. Once, when it is seen. */
export function blurIn(el: HTMLElement): Stop {
  return entrance(el, () => [play(el, { opacity: [0, 1], filter: ['blur(8px)', 'blur(0px)'], transform: ['translateY(6px)', 'none'] }, { calm: 'in' })])
}

export type ClipFrom = 'left' | 'right' | 'top' | 'bottom' | 'center'
const HIDDEN: Record<ClipFrom, string> = {
  left: 'inset(0 100% 0 0)',
  right: 'inset(0 0 0 100%)',
  top: 'inset(0 0 100% 0)',
  bottom: 'inset(100% 0 0 0)',
  center: 'inset(50%)',
}
/** A picture or panel is uncovered from one side. What is on it stands still; only the edge travels. */
export function clipReveal(el: Element, options: { from?: ClipFrom } = {}): Playing {
  return play(el, { clipPath: [HIDDEN[options.from ?? 'left'], 'inset(0)'] }, { duration: 320, ease: 'emphasis', calm: 'in' })
}

export interface StaggerFromOptions {
  /** How far each item rises, in px. */
  rise?: number
}
/**
 * Items enter in the order of their distance from one point: the cell that was pressed, say. The delays are scaled to
 * the farthest item, so the last one starts within the cap of every stagger however large the grid is.
 */
export async function staggerFrom(items: Element[], origin: Element | { x: number, y: number }, options: StaggerFromOptions = {}): Promise<void> {
  const centre = (el: Element) => {
    const box = el.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }
  const from = origin instanceof Element ? centre(origin) : origin
  const far = items.map((item) => {
    const at = centre(item)
    return Math.hypot(at.x - from.x, at.y - from.y)
  })
  const most = Math.max(...far, 1)
  const last = staggerDelay(items.length - 1, items.length)
  const rise = options.rise ?? 8
  await Promise.all(items.map((item, i) => play(item, { opacity: [0, 1], transform: [`translateY(${rise}px) scale(0.94)`, 'none'] }, { delay: far[i]! / most * last, calm: 'in' }).finished))
}

/**
 * An empty list introduces itself once: the lines of its drawing (`path[pathLength="1"]`) draw one after another, then
 * the text and the button rise. A re-render does not play it again (`data-mw-seen`).
 */
export function emptyState(el: HTMLElement): Stop {
  if (el.hasAttribute('data-mw-seen'))
    return () => {}
  const stop = entrance(el, () => {
    el.setAttribute('data-mw-seen', '')
    if (isCalm())
      return [play(el, {}, { calm: 'in' })]
    const lines = [...el.querySelectorAll('[pathLength="1"]')]
    const rest = [...el.children].filter(child => !child.matches('svg') && !child.querySelector('[pathLength="1"]'))
    return [
      ...lines.map((line, i) => play(line, { strokeDasharray: ['1', '1'], strokeDashoffset: ['1', '0'] }, { duration: 360, ease: 'through', delay: staggerDelay(i, lines.length) })),
      ...rest.map((child, i) => play(child, { opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { delay: 160 + staggerDelay(i, rest.length) })),
    ]
  })
  return () => {
    stop()
    el.removeAttribute('data-mw-seen')
  }
}

/**
 * The cover over an app that is starting. It is only shown when `ready` takes longer than 200 ms, and then leaves
 * upward, removes itself, and hands the focus to `<main>`. When `ready` fails the cover leaves as well, so whatever the
 * page has to say about it can be seen; the error is passed on.
 */
export async function curtain(cover: HTMLElement, ready: Promise<unknown>): Promise<void> {
  cover.hidden = true
  const late = setTimeout(() => (cover.hidden = false), 200)
  try {
    await ready
  }
  finally {
    clearTimeout(late)
    if (!cover.hidden)
      await play(cover, { clipPath: ['inset(0)', 'inset(0 0 100% 0)'] }, { duration: 380, ease: 'emphasis', calm: 'out', fill: 'forwards' }).finished
    const main = document.querySelector<HTMLElement>('main, [role="main"]')
    const lost = !document.activeElement || document.activeElement === document.body || cover.contains(document.activeElement)
    cover.remove()
    if (main && lost) {
      if (!main.hasAttribute('tabindex')) {
        main.setAttribute('tabindex', '-1')
        main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true })
      }
      main.focus({ preventScroll: true })
    }
  }
}
