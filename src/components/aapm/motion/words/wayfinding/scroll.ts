/**
 * Words that follow the scroll position: a way back up, a title that shrinks into its bar, an action that stays in
 * reach, a picture that follows the step being read, and a hint that there is more below. Each reads the position at
 * most once per frame and does nothing while the page is still.
 */
import type { Playing } from '../play'
import type { Stop } from './shared'

import { DURATION, isCalm, play } from '../play'
import { isPage, marker, onScroll, presence, reach, scrollerOf, scrollTo, viewOf } from './shared'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

export interface BackToTopOptions {
  /** Screens to scroll before the button appears. */
  after?: number
  /** It leaves again above this many screens. */
  near?: number
  /** Where the focus goes after the press. Default: the first heading, or `<main>`. */
  focus?: HTMLElement
}

/**
 * A button back to the top. It appears after two screens and leaves near the top; a `[data-mw-ring]` circle inside
 * it (`pathLength="1"`) is drawn as far as the page is read. Pressing scrolls up and moves the focus to the first
 * heading, so the keyboard continues from the top too. While away the button is `inert`.
 */
export function backToTop(button: HTMLElement, scroller: HTMLElement = scrollerOf(button), options: BackToTopOptions = {}): Stop {
  const { after = 2, near = 0.5 } = options
  const marks = marker()
  const here = presence(button, marks, 'scale(0.8)')
  const scope: ParentNode = isPage(scroller) ? document : scroller
  const landing = () => options.focus ?? scope.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6, [role="heading"]') ?? scope.querySelector<HTMLElement>('main, [role="main"]') ?? (isPage(scroller) ? null : scroller)
  let unreach: Stop = () => {}
  let drawn: SVGElement | null = null
  let first = true
  here.hide(true)
  const stopScroll = onScroll(scroller, () => {
    const screen = scroller.clientHeight || window.innerHeight
    const room = scroller.scrollHeight - screen
    const y = scroller.scrollTop
    drawn = button.querySelector<SVGElement>('[data-mw-ring]')
    drawn?.style.setProperty('stroke-dashoffset', String(+(1 - (room > 0 ? clamp(y / room) : 0)).toFixed(4)))
    if (!here.shown && y > screen * after) {
      here.show(first)
    }
    else if (here.shown && y < screen * near) {
      // A button that leaves never takes the focus with it.
      if (button.contains(document.activeElement))
        land()
      here.hide()
    }
    first = false
  })
  function land() {
    const to = landing()
    if (to) {
      unreach()
      unreach = reach(to)
    }
  }
  const press = () => {
    scrollTo(scroller, 0)
    land()
  }
  button.addEventListener('click', press)
  return () => {
    button.removeEventListener('click', press)
    stopScroll()
    here.stop()
    unreach()
    drawn?.style.removeProperty('stroke-dashoffset')
    if (drawn && !drawn.getAttribute('style'))
      drawn.removeAttribute('style')
    marks.restore()
  }
}

const timelines = () => typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline: scroll()')

/**
 * A large title that becomes the small title of its bar while the first screenful scrolls away. The header holds
 * `[data-mw-title-bar]` with `[data-mw-title-small]` in it, and `[data-mw-title-big]` under the bar. One number,
 * `--mw-title-p` (0 at the top, 1 once the large row is gone), drives everything in the CSS: where the browser has
 * scroll timelines it comes from the scroll position itself, elsewhere it is written once per frame. In calm mode the
 * large title does not travel: the small one fades in when the large row has left (`data-mw-collapsed`).
 */
export function largeTitle(header: HTMLElement, scroller: HTMLElement = scrollerOf(header)): Stop {
  const marks = marker()
  const part = (name: string) => header.querySelector<HTMLElement>(`[data-mw-title-${name}]`)
  const within = (el: HTMLElement) => {
    let x = 0
    let y = 0
    for (let n: HTMLElement | null = el; n && n !== header; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft
      y += n.offsetTop
    }
    return { x, y: y + el.offsetHeight / 2 }
  }
  let room = 0
  let native = false
  function measure() {
    const big = part('big')
    const small = part('small')
    if (!big || !small)
      return
    marks.set(small, 'aria-hidden', 'true') // the same words twice: a screen reader gets the heading only
    room = Math.max(0, header.offsetHeight - (part('bar')?.offsetHeight ?? header.offsetHeight - 64))
    const from = within(big)
    const to = within(small)
    const scale = Number.parseFloat(getComputedStyle(small).fontSize) / Number.parseFloat(getComputedStyle(big).fontSize)
    header.style.setProperty('--mw-title-room', `${room}px`)
    header.style.setProperty('--mw-title-x', `${to.x - from.x}px`)
    header.style.setProperty('--mw-title-y', `${to.y - from.y}px`)
    header.style.setProperty('--mw-title-scale', String(Number.isFinite(scale) && scale > 0 ? +scale.toFixed(4) : 1))
    if (timelines() && scrollerOf(header) === scroller) {
      marks.set(header, 'data-mw-native', '')
      native = getComputedStyle(header).animationName === 'mw-large-title'
    }
  }
  measure()
  const stopScroll = onScroll(scroller, () => {
    const p = room > 0 ? clamp(scroller.scrollTop / room) : 0
    if (!native || isCalm())
      header.style.setProperty('--mw-title-p', String(+p.toFixed(4)))
    else
      header.style.removeProperty('--mw-title-p')
    marks.set(header, 'data-mw-collapsed', p >= 0.999 ? '' : null)
  })
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined
  sizes?.observe(header)
  return () => {
    stopScroll()
    sizes?.disconnect()
    for (const name of ['room', 'x', 'y', 'scale', 'p'])
      header.style.removeProperty(`--mw-title-${name}`)
    if (!header.getAttribute('style'))
      header.removeAttribute('style')
    marks.restore()
  }
}

export interface StickyCtaOptions {
  /** The end of the page: once it is in view the bar leaves, since the real button, or the footer, is there. */
  until?: Element
  /** The box that scrolls, when it is not the page. */
  root?: HTMLElement
  /** Gets `--mw-sticky-cta`, the height the bar covers. Default: `root`, or `<html>`. */
  host?: HTMLElement
}

/**
 * The page's main action, kept in reach. While `anchor` (the real button) is out of view, `bar` rises at the foot of
 * the view; it leaves when the button is back, or when `until` shows. Away, the bar is `inert`. Its height is
 * published as `--mw-sticky-cta` (0px while away), so `padding-block-end: var(--mw-sticky-cta)` keeps the last row
 * clear. A bar that holds the keyboard focus stays until the focus has left it.
 */
export function stickyCta(bar: HTMLElement, anchor: Element, options: StickyCtaOptions = {}): Stop {
  const host = options.host ?? options.root ?? document.documentElement
  const marks = marker()
  const here = presence(bar, marks, 'translateY(100%)')
  const before = host.style.getPropertyValue('--mw-sticky-cta')
  let anchorSeen = true
  let endSeen = false
  let first = true
  const publish = () => host.style.setProperty('--mw-sticky-cta', here.shown ? `${bar.offsetHeight}px` : '0px')
  function decide() {
    const want = !anchorSeen && !endSeen
    if (want === here.shown)
      return
    if (want) {
      here.show(first)
    }
    else {
      if (bar.contains(document.activeElement)) {
        // The same action is in view again: the focus moves to it. Otherwise the bar waits for the focus to leave.
        if (!anchorSeen || !(anchor instanceof HTMLElement))
          return
        anchor.focus({ preventScroll: true })
      }
      here.hide(first)
    }
    publish()
  }
  here.hide(true)
  publish()
  const watch = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.target === anchor)
            anchorSeen = entry.isIntersecting
          else
            endSeen = entry.isIntersecting
        }
        decide()
        first = false
      }, { root: options.root ?? null })
    : undefined
  watch?.observe(anchor)
  if (options.until)
    watch?.observe(options.until)
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(publish) : undefined
  sizes?.observe(bar)
  const left = () => setTimeout(decide)
  bar.addEventListener('focusout', left)
  return () => {
    watch?.disconnect()
    sizes?.disconnect()
    bar.removeEventListener('focusout', left)
    here.stop()
    if (before)
      host.style.setProperty('--mw-sticky-cta', before)
    else
      host.style.removeProperty('--mw-sticky-cta')
    if (!host.getAttribute('style'))
      host.removeAttribute('style')
    marks.restore()
  }
}

export interface ScrollStepsOptions {
  /** The box that scrolls, when it is not the page. */
  root?: HTMLElement
  /** Called when another step becomes the current one. */
  onStep?: (index: number, step: HTMLElement) => void
}

/**
 * A pinned picture that follows the text beside it. The `[data-mw-step-item]` nearest the middle of the view is the
 * current step: it gets `data-mw-current` and `aria-current="step"`, the root gets `data-mw-step="n"`, and the nth
 * `[data-mw-step-layer]` gets `data-mw-current`, which the CSS crossfades. Steps should be buttons: pressing one
 * makes it current and brings it to the middle. The page is never scrolled for the reader otherwise.
 */
export function scrollSteps(root: HTMLElement, options: ScrollStepsOptions = {}): Stop {
  const marks = marker()
  const scroller = options.root ?? scrollerOf(root)
  const steps = () => [...root.querySelectorAll<HTMLElement>('[data-mw-step-item]')]
  const layers = () => [...root.querySelectorAll<HTMLElement>('[data-mw-step-layer]')]
  const inBand = new Set<Element>()
  let current = -1
  let chosen = false
  let settle: ReturnType<typeof setTimeout> | undefined
  function set(index: number) {
    const all = steps()
    all.forEach((step, i) => {
      marks.set(step, 'data-mw-current', i === index ? '' : null)
      marks.set(step, 'aria-current', i === index ? 'step' : null)
    })
    const pictures = layers()
    const shown = Math.min(index, pictures.length - 1)
    pictures.forEach((layer, i) => marks.set(layer, 'data-mw-current', i === shown ? '' : null))
    marks.set(root, 'data-mw-step', String(index))
    if (index !== current && all[index]) {
      current = index
      options.onStep?.(index, all[index])
    }
  }
  const middle = () => {
    const view = viewOf(scroller)
    return view.top + view.height / 2
  }
  /** Of the steps in the middle band, or of all when none is there, the one whose centre is nearest. */
  function pick() {
    const all = steps()
    if (!all.length || chosen)
      return
    const near = all.filter(step => inBand.has(step))
    const line = middle()
    let best = all[0]!
    let off = Infinity
    for (const step of near.length ? near : all) {
      const box = step.getBoundingClientRect()
      const d = Math.abs(box.top + box.height / 2 - line)
      if (d < off) {
        off = d
        best = step
      }
    }
    set(all.indexOf(best))
  }
  const watch = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            inBand.add(entry.target)
          else
            inBand.delete(entry.target)
        }
        pick()
      }, { root: isPage(scroller) ? null : scroller, rootMargin: '-45% 0px -45% 0px' })
    : undefined
  function observe() {
    watch?.disconnect()
    inBand.clear()
    for (const step of steps())
      watch?.observe(step)
  }
  // A list of steps that a framework renders again is watched again.
  const changes = typeof MutationObserver === 'function'
    ? new MutationObserver((records) => {
        if (records.some(r => [...r.addedNodes, ...r.removedNodes].some(n => n instanceof Element && (n.matches('[data-mw-step-item]') || n.querySelector('[data-mw-step-item]'))))) {
          observe()
          pick()
        }
      })
    : undefined
  changes?.observe(root, { childList: true, subtree: true })
  const free = () => {
    clearTimeout(settle)
    chosen = false
  }
  const target: HTMLElement | Window = isPage(scroller) ? window : scroller
  const press = (e: Event) => {
    const step = (e.target as Element).closest?.('[data-mw-step-item]') as HTMLElement | null
    const index = step && root.contains(step) ? steps().indexOf(step) : -1
    if (index < 0)
      return
    // The reader's choice holds while the page travels there, also for a step that cannot reach the middle.
    free()
    set(index)
    chosen = true
    settle = setTimeout(free, isCalm() ? 120 : 900)
    const view = viewOf(scroller)
    const box = step!.getBoundingClientRect()
    scrollTo(scroller, scroller.scrollTop + box.top + box.height / 2 - (view.top + view.height / 2))
  }
  const arrived = () => chosen && free()
  root.addEventListener('click', press)
  target.addEventListener('scrollend', arrived)
  observe()
  pick()
  return () => {
    watch?.disconnect()
    changes?.disconnect()
    free()
    root.removeEventListener('click', press)
    target.removeEventListener('scrollend', arrived)
    marks.restore()
  }
}

/**
 * A chevron at the edge of a box that scrolls (`.mw-scroll-hint`). It shows only while there is something to scroll
 * to, nudges twice when it is first seen, and then rests. The first scroll takes it away for good: the reader knows.
 * Sideways with `data-axis="x"`. In calm mode the chevron is there without the nudge.
 */
export function scrollHint(el: HTMLElement, scroller: HTMLElement = scrollerOf(el)): Stop {
  const marks = marker()
  const sideways = el.dataset.axis === 'x'
  const room = () => sideways ? scroller.scrollWidth - scroller.clientWidth : scroller.scrollHeight - scroller.clientHeight
  const at = () => sideways ? Math.abs(scroller.scrollLeft) : scroller.scrollTop
  const target: HTMLElement | Window = isPage(scroller) ? window : scroller
  let gone = false
  let nudged = false
  let seen = typeof IntersectionObserver !== 'function'
  let run: Playing | undefined
  let sizes: ResizeObserver | undefined
  let watch: IntersectionObserver | undefined
  marks.set(el, 'aria-hidden', 'true')
  function nudge(times: number) {
    const step = sideways ? 'translateX(4px)' : 'translateY(4px)'
    const mine = run = play(el, { transform: ['none', step, 'none'] }, { duration: DURATION.travel, ease: 'through' })
    void mine.finished.then(() => {
      if (run !== mine)
        return
      run = undefined
      if (times > 1 && !gone && !isCalm())
        nudge(times - 1)
    })
  }
  function check() {
    if (gone)
      return
    if (at() > 1) {
      leave()
      return
    }
    const can = room() > 1
    marks.set(el, 'data-mw-hidden', can ? null : '')
    if (can && seen && !nudged) {
      nudged = true
      nudge(2)
    }
  }
  function quiet() {
    target.removeEventListener('scroll', check)
    sizes?.disconnect()
    watch?.disconnect()
  }
  function leave() {
    gone = true
    quiet()
    run?.cancel()
    const out = run = play(el, { opacity: [1, 0] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
    void out.finished.then(() => {
      if (run !== out)
        return
      marks.set(el, 'data-mw-hidden', '')
      out.cancel()
      run = undefined
    })
  }
  if (typeof ResizeObserver === 'function')
    sizes = new ResizeObserver(check)
  sizes?.observe(scroller)
  for (const child of scroller.children)
    sizes?.observe(child)
  if (typeof IntersectionObserver === 'function') {
    watch = new IntersectionObserver((entries) => {
      seen = entries.some(entry => entry.isIntersecting)
      check()
    })
    watch.observe(el)
  }
  target.addEventListener('scroll', check, { passive: true })
  check()
  return () => {
    gone = true
    quiet()
    run?.cancel()
    run = undefined
    marks.restore()
  }
}
