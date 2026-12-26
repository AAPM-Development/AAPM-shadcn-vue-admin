/**
 * Layout and shared element. `flip` measures, lets you change the page, and lets every element glide from
 * where it was. `shareElement` hands one object to the next screen through the View Transitions API and
 * falls back to `flip` where the browser has none.
 */
import type { PlayOptions } from './play'

import { DURATION, EASE, isCalm, play, staggerDelay } from './play'

type Items = Element | Iterable<Element>
const list = (items: Items): HTMLElement[] => [...(items instanceof Element ? items.children : items)] as HTMLElement[]

/**
 * Moves the children of `container` from their old place to the new one. New children fade in, in
 * order; children that stay only travel (transform), so nothing re-lays out per frame.
 */
export async function flip(container: Items | (() => Items), change: () => unknown, options: PlayOptions = {}): Promise<void> {
  const read = () => list(typeof container === 'function' ? container() : container)
  const before = new Map(read().map(el => [el, el.getBoundingClientRect()]))
  await change()
  const after = read()
  const fresh = after.filter(el => !before.has(el))
  await Promise.all(after.map((el) => {
    const old = before.get(el)
    if (!old)
      return play(el, { opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { calm: 'in', delay: staggerDelay(fresh.indexOf(el), fresh.length) }).finished
    const now = el.getBoundingClientRect()
    const dx = old.left - now.left
    const dy = old.top - now.top
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5)
      return undefined
    return play(el, { transform: [`translate(${dx}px, ${dy}px)`, 'none'] }, { spring: 'settle', ...options }).finished
  }))
}

/**
 * Grows `el` from the box of `source` (a card into its panel, a button into its form) and back. Only the
 * frame is stretched, with its corners corrected; what is inside fades in at its real size.
 */
export function growFrom(el: HTMLElement, source: Element | DOMRect, options: { leave?: boolean } = {}) {
  const box = source instanceof Element ? source.getBoundingClientRect() : source
  const now = el.getBoundingClientRect()
  const radius = Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  const inset = [box.top - now.top, now.right - box.right, now.bottom - box.bottom, box.left - now.left].map(n => `${Math.max(0, n)}px`).join(' ')
  // The part of the source outside the panel is reached by moving, the rest by opening the clip.
  const shift = `translate(${Math.min(0, box.left - now.left) + Math.max(0, box.right - now.right)}px, ${Math.min(0, box.top - now.top) + Math.max(0, box.bottom - now.bottom)}px)`
  const small = { clipPath: `inset(${inset} round ${radius}px)`, transform: shift }
  const full = { clipPath: `inset(0px round ${radius}px)`, transform: 'none' }
  return options.leave
    ? play(el, [full, { ...small, opacity: 0 }], { duration: DURATION.base, ease: 'exit', calm: 'out', fill: 'forwards' })
    : play(el, [small, full], { spring: 'settle', calm: 'in' })
}

/**
 * The tapped object becomes the object on the next screen. `from` is the element now, `to` returns the
 * matching element after `update` has rendered. Names are set for this one transition and then removed, so
 * two cards can never claim the same name (the browser would drop the transition).
 */
export async function shareElement(from: HTMLElement, update: () => unknown, to: () => HTMLElement | null | undefined): Promise<void> {
  if (isCalm()) {
    await update()
    const target = to()
    if (target)
      play(target, {}, { calm: 'in' })
    return
  }
  if (!('startViewTransition' in document)) {
    const box = from.getBoundingClientRect()
    await update()
    const target = to()
    if (target)
      await growFrom(target, box).finished
    return
  }
  const name = 'aapm-shared'
  from.style.viewTransitionName = name
  const root = document.documentElement
  root.dataset.aapmSharing = ''
  let target: HTMLElement | null | undefined
  const transition = document.startViewTransition(async () => {
    from.style.viewTransitionName = ''
    await update()
    target = to()
    if (target)
      target.style.viewTransitionName = name
  })
  try {
    await transition.finished
  }
  finally {
    if (target)
      target.style.viewTransitionName = ''
    delete root.dataset.aapmSharing
  }
}

/**
 * The new state of the whole page opens as a circle from where it was chosen: the theme from its switch, an app's
 * colour from its tile. `update` changes the page. Without View Transitions, and in calm mode, it simply changes.
 */
export async function revealFrom(origin: Element | { x: number, y: number }, update: () => unknown): Promise<void> {
  if (isCalm() || typeof document.startViewTransition !== 'function') {
    await update()
    return
  }
  const box = origin instanceof Element ? origin.getBoundingClientRect() : undefined
  const x = box ? box.left + box.width / 2 : (origin as { x: number }).x
  const y = box ? box.top + box.height / 2 : (origin as { y: number }).y
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const root = document.documentElement
  root.dataset.aapmRevealing = '' // the CSS switches the browser's own cross-fade off for this one transition
  const transition = document.startViewTransition(() => update())
  try {
    await transition.ready
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 420, easing: EASE.through, pseudoElement: '::view-transition-new(root)' },
    )
    await transition.finished
  }
  catch {
    // A transition the browser skipped (a hidden tab, a second one started) has still changed the page.
  }
  finally {
    delete root.dataset.aapmRevealing
  }
}

/** Swaps content in place and lets its box change size smoothly: morphing buttons, menus, tab panels. */
export async function resize(el: HTMLElement, change: () => unknown): Promise<void> {
  const from = el.getBoundingClientRect()
  await change()
  if (isCalm())
    return
  const to = el.getBoundingClientRect()
  if (Math.abs(from.width - to.width) < 1 && Math.abs(from.height - to.height) < 1)
    return
  const run = el.animate(
    { width: [`${from.width}px`, `${to.width}px`], height: [`${from.height}px`, `${to.height}px`], overflow: ['clip', 'clip'] },
    { duration: DURATION.travel, easing: EASE.emphasis },
  )
  await run.finished.catch(() => {})
}
