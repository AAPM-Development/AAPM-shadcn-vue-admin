import type { Playing } from '../play'

import { DURATION, isCalm, play } from '../play'
import { claim, keep } from '../surfaces/shared'

type Stop = () => void

interface Box { left: number, top: number, width: number, height: number }

export interface HoverPillOptions {
  /** Which children count. Default `[data-mw-item]`, or all of them. */
  items?: string
}
/**
 * One soft highlight that glides to the item under the pointer or with the keyboard focus, and leaves with it. It
 * marks attention; the chosen item keeps its own look. It lies behind the items as the first child of the list.
 */
export function hoverPill(list: HTMLElement, options: HoverPillOptions = {}): Stop {
  claim(list, 'hover-pill')
  const pill = document.createElement('span')
  pill.className = 'mw-hover-pill'
  pill.setAttribute('aria-hidden', 'true')
  const styled = list.hasAttribute('style')
  const placed = !/absolute|fixed|relative|sticky/.test(getComputedStyle(list).position)
  if (placed)
    list.style.position = 'relative'
  // Its own stacking context, so that "behind the items" is still in front of the list's background.
  const isolated = list.style.isolation
  list.style.isolation = 'isolate'
  let run: Playing | undefined
  let on: Element | undefined

  const itemOf = (target: EventTarget | null) => {
    if (!(target instanceof Element))
      return undefined
    const own = options.items ?? (list.querySelector('[data-mw-item]') ? '[data-mw-item]' : undefined)
    const item = own ? target.closest(own) : [...list.children].find(child => child !== pill && child.contains(target))
    return item && list.contains(item) && item !== list ? item : undefined
  }
  function boxOf(item: Element): Box {
    const home = list.getBoundingClientRect()
    const box = item.getBoundingClientRect()
    return { left: box.left - home.left - list.clientLeft + list.scrollLeft, top: box.top - home.top - list.clientTop + list.scrollTop, width: box.width, height: box.height }
  }
  function lay(item: Element) {
    const box = boxOf(item)
    Object.assign(pill.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, borderRadius: getComputedStyle(item).borderRadius })
  }
  function to(item: Element | undefined) {
    if (item === on)
      return
    const before = on && pill.isConnected ? pill.getBoundingClientRect() : undefined
    on = item
    run?.cancel()
    if (!item) {
      const going = run = play(pill, { opacity: [1, 0] }, { duration: DURATION.exit, ease: 'linear', calm: 'out', fill: 'forwards' })
      void going.finished.then(() => {
        if (run === going && !on) {
          pill.remove()
          going.cancel()
        }
      })
      return
    }
    if (list.firstElementChild !== pill)
      list.prepend(pill)
    lay(item)
    const now = pill.getBoundingClientRect()
    run = before?.width && now.width
      ? play(pill, { transform: [`translate(${before.left - now.left}px, ${before.top - now.top}px) scale(${before.width / now.width}, ${before.height / now.height})`, 'none'] }, { spring: 'snap' })
      : play(pill, { opacity: [0, 1] }, { duration: DURATION.exit, calm: 'in' })
  }
  const over = (event: PointerEvent) => {
    if (event.pointerType !== 'touch')
      to(itemOf(event.target) ?? on)
  }
  const focused = () => {
    const active = document.activeElement
    return active && list.contains(active) && active.matches(':focus-visible') ? itemOf(active) : undefined
  }
  const leave = () => to(focused())
  const focus = () => to(focused() ?? on)
  const blur = () => queueMicrotask(() => !list.matches(':hover') && to(focused()))
  list.addEventListener('pointerover', over)
  list.addEventListener('pointerleave', leave)
  list.addEventListener('focusin', focus)
  list.addEventListener('focusout', blur)
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(() => on && lay(on)) : undefined
  sizes?.observe(list)
  return keep(list, 'hover-pill', () => {
    list.removeEventListener('pointerover', over)
    list.removeEventListener('pointerleave', leave)
    list.removeEventListener('focusin', focus)
    list.removeEventListener('focusout', blur)
    sizes?.disconnect()
    run?.cancel()
    pill.remove()
    if (placed)
      list.style.position = ''
    list.style.isolation = isolated
    if (!styled && !list.getAttribute('style'))
      list.removeAttribute('style')
  })
}

/**
 * For people who use the keyboard: one ring glides from the control that had the focus to the one that has it now.
 * The browser's own outline is taken off only the element the ring is drawn on (`data-mw-focus`), so without the
 * script every control has its ring again. The first press of the pointer puts it away.
 */
export function focusGlide(root: HTMLElement = document.body): Stop {
  claim(root, 'focus-glide')
  const ring = document.createElement('div')
  ring.className = 'mw-focus-ring'
  ring.setAttribute('aria-hidden', 'true')
  let run: Playing | undefined
  let on: HTMLElement | undefined
  let frame = 0

  function lay() {
    if (!on)
      return
    const box = on.getBoundingClientRect()
    Object.assign(ring.style, { left: `${box.left - 3}px`, top: `${box.top - 3}px`, width: `${box.width + 6}px`, height: `${box.height + 6}px`, borderRadius: `calc(${getComputedStyle(on).borderTopLeftRadius} + 3px)` })
  }
  function off() {
    run?.cancel()
    run = undefined
    on?.removeAttribute('data-mw-focus')
    on = undefined
    ring.remove()
  }
  const focus = (event: FocusEvent) => {
    const next = event.target
    // A field shows its own frame, and a top layer (an open dialog) would cover the ring.
    if (!(next instanceof HTMLElement) || !next.matches(':focus-visible') || next.closest('dialog, [popover]')) {
      off()
      return
    }
    const before = on && ring.isConnected ? ring.getBoundingClientRect() : undefined
    on?.removeAttribute('data-mw-focus')
    on = next
    on.setAttribute('data-mw-focus', '')
    if (!ring.isConnected)
      document.body.append(ring)
    run?.cancel()
    lay()
    const now = ring.getBoundingClientRect()
    if (before?.width && now.width && !isCalm())
      run = play(ring, { transform: [`translate(${before.left - now.left}px, ${before.top - now.top}px) scale(${before.width / now.width}, ${before.height / now.height})`, 'none'] }, { spring: 'snap' })
  }
  const blur = () => queueMicrotask(() => (!document.activeElement || document.activeElement === document.body || !root.contains(document.activeElement)) && off())
  const moved = () => {
    if (on) {
      frame ||= requestAnimationFrame(() => {
        frame = 0
        if (on?.isConnected)
          lay()
        else
          off()
      })
    }
  }
  root.addEventListener('focusin', focus)
  root.addEventListener('focusout', blur)
  root.addEventListener('pointerdown', off, true)
  addEventListener('scroll', moved, { capture: true, passive: true })
  addEventListener('resize', moved)
  return keep(root, 'focus-glide', () => {
    cancelAnimationFrame(frame)
    root.removeEventListener('focusin', focus)
    root.removeEventListener('focusout', blur)
    root.removeEventListener('pointerdown', off, true)
    removeEventListener('scroll', moved, { capture: true })
    removeEventListener('resize', moved)
    off()
  })
}
