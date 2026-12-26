/** Words tied to scrolling. CSS scroll timelines do the work where the browser has them; script is the fallback. */
import { isCalm } from './play'

type Stop = () => void
const native = () => typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline: scroll()')
function scrollerOf(el: Element) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(p).overflowY))
      return p
  }
  return document.scrollingElement as HTMLElement ?? document.documentElement
}
function onScroll(scroller: HTMLElement, run: () => void): Stop {
  const target = scroller === document.scrollingElement || scroller === document.documentElement ? window : scroller
  let frame = 0
  const queue = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      run()
    })
  }
  target.addEventListener('scroll', queue, { passive: true })
  addEventListener('resize', queue)
  run()
  return () => {
    cancelAnimationFrame(frame)
    target.removeEventListener('scroll', queue)
    removeEventListener('resize', queue)
  }
}

/** A bar that is exactly as long as what has been read. Position, not decoration: stays on in calm mode. */
export function scrollProgress(bar: HTMLElement, scroller: HTMLElement = scrollerOf(bar)): Stop {
  bar.style.transformOrigin = '0 50%'
  return onScroll(scroller, () => {
    const room = scroller.scrollHeight - scroller.clientHeight
    bar.style.transform = `scaleX(${room > 0 ? Math.min(1, scroller.scrollTop / room) : 0})`
  })
}

/** Layers drift by `data-depth` (0 = with the page, 1 = pinned) while their frame crosses the screen. */
export function parallax(frame: HTMLElement, scroller: HTMLElement = scrollerOf(frame)): Stop {
  if (isCalm())
    return () => {}
  const layers = [...frame.querySelectorAll<HTMLElement>('[data-depth]')]
  if (native()) {
    frame.dataset.mwParallax = ''
    for (const l of layers)
      l.style.setProperty('--mw-depth', l.dataset.depth!)
    return () => delete frame.dataset.mwParallax
  }
  return onScroll(scroller, () => {
    const view = scroller.getBoundingClientRect()
    const b = frame.getBoundingClientRect()
    const p = (b.top + b.height / 2 - (scroller === document.documentElement ? innerHeight / 2 : view.top + view.height / 2)) / b.height
    for (const l of layers)
      l.style.transform = `translateY(${-p * Number(l.dataset.depth) * 60}px)`
  })
}

/** A bar that leaves while reading down and returns at the first move up. Not for toolbars in use. */
export function autoHide(bar: HTMLElement, scroller: HTMLElement = scrollerOf(bar)): Stop {
  let last = scroller.scrollTop
  const stop = onScroll(scroller, () => {
    const y = Math.max(0, scroller.scrollTop)
    if (Math.abs(y - last) < 6)
      return
    // Never hide what holds the keyboard focus.
    bar.toggleAttribute('data-mw-away', y > last && y > 48 && !bar.contains(document.activeElement))
    last = y
  })
  return () => {
    stop()
    bar.removeAttribute('data-mw-away')
  }
}

/**
 * A table of contents that knows where the reader is: the link of the section under the upper third of the view gets
 * `aria-current="location"`, and `--mw-spy-y` / `--mw-spy-h` on the nav place its marker (`.mw-spy`). At the very end
 * the last section counts, also when it is too short to reach the line.
 */
export function scrollSpy(nav: HTMLElement, scroller?: HTMLElement): Stop {
  const links = () => [...nav.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')].filter(a => a.hash.length > 1 && document.getElementById(decodeURIComponent(a.hash.slice(1))))
  const sectionOf = (a: HTMLAnchorElement) => document.getElementById(decodeURIComponent(a.hash.slice(1)))!
  const first = links()[0]
  const box = scroller ?? (first ? scrollerOf(sectionOf(first)) : document.documentElement)
  const whole = box === document.documentElement || box === document.scrollingElement
  let last: HTMLAnchorElement | undefined
  const stop = onScroll(box, () => {
    const view = whole ? { top: 0, height: innerHeight } : box.getBoundingClientRect()
    const line = view.top + Math.min(view.height * 0.3, 160)
    const all = links()
    let current: HTMLAnchorElement | undefined = all[0]
    for (const a of all) {
      if (sectionOf(a).getBoundingClientRect().top <= line)
        current = a
    }
    if (box.scrollTop > 0 && box.scrollHeight - box.clientHeight - box.scrollTop < 2)
      current = all.at(-1)
    if (current !== last) {
      last?.removeAttribute('aria-current')
      current?.setAttribute('aria-current', 'location')
      last = current
    }
    if (current) {
      const n = nav.getBoundingClientRect()
      const c = current.getBoundingClientRect()
      nav.style.setProperty('--mw-spy-y', `${c.top - n.top + nav.scrollTop - nav.clientTop}px`)
      nav.style.setProperty('--mw-spy-h', `${c.height}px`)
    }
  })
  return () => {
    stop()
    last?.removeAttribute('aria-current')
    nav.style.removeProperty('--mw-spy-y')
    nav.style.removeProperty('--mw-spy-h')
  }
}

/**
 * Says that a scrolling box holds more: `data-mw-start` and `data-mw-end` are set while there is content that way, and
 * the CSS fades that edge (`.mw-edges`). Sideways by default, upright with `data-axis="y"`. For wide tables, tab rows
 * and chip rows, where a cut-off column is easy to miss.
 */
export function scrollEdges(el: HTMLElement): Stop {
  let frame = 0
  const run = () => {
    frame = 0
    const upright = el.dataset.axis === 'y'
    const at = upright ? el.scrollTop : Math.abs(el.scrollLeft)
    const room = upright ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth
    el.toggleAttribute('data-mw-start', at > 1)
    el.toggleAttribute('data-mw-end', at < room - 1)
  }
  const queue = () => (frame ||= requestAnimationFrame(run))
  el.addEventListener('scroll', queue, { passive: true })
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(queue) : undefined
  sizes?.observe(el)
  for (const child of el.children)
    sizes?.observe(child)
  run()
  return () => {
    cancelAnimationFrame(frame)
    el.removeEventListener('scroll', queue)
    sizes?.disconnect()
    el.removeAttribute('data-mw-start')
    el.removeAttribute('data-mw-end')
  }
}

/**
 * A bar that lies flat on the page at the top and becomes a sheet once the page has moved under it: `data-mw-raised`
 * (`.mw-raise`). Two states and nothing in between, and the bar itself never moves.
 */
export function raiseBar(bar: HTMLElement, scroller: HTMLElement = scrollerOf(bar)): Stop {
  const stop = onScroll(scroller, () => bar.toggleAttribute('data-mw-raised', scroller.scrollTop > 4))
  return () => {
    stop()
    bar.removeAttribute('data-mw-raised')
  }
}
