/** What the wayfinding words share: the scroller of an element, one run per frame, and marks that can be taken back. */
import type { Playing } from '../play'

import { DURATION, isCalm, play } from '../play'

export type Stop = () => void

export const isPage = (scroller: Element) => scroller === document.scrollingElement || scroller === document.documentElement || scroller === document.body

/** The nearest box that scrolls upright, or the page. */
export function scrollerOf(el: Element): HTMLElement {
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(p).overflowY))
      return p
  }
  return (document.scrollingElement ?? document.documentElement) as HTMLElement
}

/** Top edge and height of what a scroller shows, in viewport coordinates. */
export function viewOf(scroller: HTMLElement): { top: number, height: number } {
  if (isPage(scroller))
    return { top: 0, height: window.innerHeight }
  const box = scroller.getBoundingClientRect()
  return { top: box.top + scroller.clientTop, height: scroller.clientHeight }
}

/** Calls `run` now, and then at most once per frame while the scroller moves or the window changes size. */
export function onScroll(scroller: HTMLElement, run: () => void): Stop {
  const target: HTMLElement | Window = isPage(scroller) ? window : scroller
  let frame = 0
  const queue = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      run()
    })
  }
  target.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', queue)
  run()
  return () => {
    cancelAnimationFrame(frame)
    target.removeEventListener('scroll', queue)
    window.removeEventListener('resize', queue)
  }
}

/** Smooth for a reader who wants movement, at once for one who does not. */
export function scrollTo(scroller: HTMLElement, top: number) {
  const to = Math.max(0, top)
  if (typeof scroller.scrollTo === 'function')
    scroller.scrollTo({ top: to, behavior: isCalm() ? 'auto' : 'smooth' })
  else
    scroller.scrollTop = to
}

/**
 * Attributes a word puts on elements it does not own. Each first value is kept, so `restore()` leaves every element
 * as it was found, also when the word wrote the same attribute many times.
 */
export function marker() {
  const was = new Map<Element, Map<string, string | null>>()
  return {
    set(el: Element, name: string, value: string | null) {
      let kept = was.get(el)
      if (!kept)
        was.set(el, kept = new Map())
      if (!kept.has(name))
        kept.set(name, el.getAttribute(name))
      if (value === null)
        el.removeAttribute(name)
      else if (el.getAttribute(name) !== value)
        el.setAttribute(name, value)
    },
    restore() {
      for (const [el, kept] of was) {
        for (const [name, value] of kept) {
          if (value === null)
            el.removeAttribute(name)
          else
            el.setAttribute(name, value)
        }
      }
      was.clear()
    },
  }
}

export type Marker = ReturnType<typeof marker>

/**
 * A control that is only there while it is needed. Away, it is `inert` and carries `data-mw-hidden` (the CSS takes it
 * out of sight); coming and going are one short movement each, and a change of mind half way continues from where
 * the control is.
 */
export function presence(el: HTMLElement, marks: Marker, away: string) {
  let run: Playing | undefined
  let shown = false
  /** Where a running movement has brought the control. */
  const now = () => {
    const style = getComputedStyle(el)
    return { opacity: style.opacity || '1', transform: style.transform && style.transform !== 'none' ? style.transform : 'none' }
  }
  return {
    get shown() {
      return shown
    },
    show(instant = false) {
      const from = run ? now() : { opacity: '0', transform: away }
      run?.cancel()
      run = undefined
      shown = true
      marks.set(el, 'data-mw-hidden', null)
      marks.set(el, 'inert', null)
      if (instant)
        return
      const coming = run = play(el, { opacity: [from.opacity, '1'], transform: [from.transform, 'none'] }, { duration: DURATION.base, calm: 'in' })
      void coming.finished.then(() => run === coming && (run = undefined))
    },
    hide(instant = false) {
      const from = run ? now() : { opacity: '1', transform: 'none' }
      run?.cancel()
      run = undefined
      shown = false
      marks.set(el, 'inert', '')
      if (instant) {
        marks.set(el, 'data-mw-hidden', '')
        return
      }
      const going = run = play(el, { opacity: [from.opacity, '0'], transform: [from.transform, away] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
      void going.finished.then(() => {
        if (run !== going)
          return
        marks.set(el, 'data-mw-hidden', '')
        going.cancel()
        run = undefined
      })
    },
    stop() {
      run?.cancel()
      run = undefined
    },
  }
}

/**
 * Puts the keyboard focus on an element that may not take it by itself: `tabindex="-1"` is added only when needed and
 * leaves again when the focus moves on. The page does not scroll for it.
 */
export function reach(el: HTMLElement): Stop {
  if (el.tabIndex >= 0 || el.hasAttribute('tabindex')) {
    el.focus({ preventScroll: true })
    return () => {}
  }
  const undo = () => {
    el.removeEventListener('blur', undo)
    el.removeAttribute('tabindex')
  }
  el.setAttribute('tabindex', '-1')
  el.addEventListener('blur', undo)
  el.focus({ preventScroll: true })
  return undo
}
