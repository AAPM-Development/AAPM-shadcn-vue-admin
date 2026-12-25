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
