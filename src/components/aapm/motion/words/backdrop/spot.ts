/**
 * Two ways to take the eye off most of a page: `spotOn` dims everything except the one thing that was just made, for
 * a moment; `scrim` veils a region for as long as it is being worked on. Neither blocks the rest of the page.
 */
import { spoken } from '../aria'
import { DURATION, isCalm, play } from '../play'

type Stop = () => void

export interface SpotOptions {
  /** Milliseconds until it lets go by itself. Default 2400. */
  hold?: number
  /** Room around the target inside the hole, in px. Default 6. */
  pad?: number
  /** Said to a screen reader when the light goes on, for example "Faktur 0412 dibuat". */
  label?: string
  /** Called once when the light is gone, however it ended. */
  onRelease?: () => void
}

/** Everything outside a rounded box. The outer edge lies far beyond any viewport, so it needs no measuring. */
function holeAround(box: DOMRect, pad: number, radius: number): string {
  const x = Math.round(box.left - pad)
  const y = Math.round(box.top - pad)
  const w = Math.max(0, Math.round(box.width + pad * 2))
  const h = Math.max(0, Math.round(box.height + pad * 2))
  const r = Math.max(0, Math.min(radius, w / 2, h / 2))
  const turn = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`
  return `path(evenodd, "M-9 -9H99999V99999H-9Z M${x + r} ${y}h${w - r * 2}${turn(r, r)}v${h - r * 2}${turn(-r, r)}h${r * 2 - w}${turn(-r, -r)}v${r * 2 - h}${turn(r, -r)}Z")`
}

let lit: Stop | undefined

/**
 * After an action the page dims except `target`: a fixed layer with a hole on the target's box that follows scroll
 * and resize, and lets go on any key, any press, a scroll of more than a screen, or after `hold`. It takes no pointer
 * events and moves no focus, so nothing has to be dismissed. In calm mode the target gets an outline instead.
 */
export function spotOn(target: Element, { hold = 2400, pad = 6, label, onRelease }: SpotOptions = {}): Stop {
  lit?.()
  const calm = isCalm()
  const layer = document.createElement('div')
  layer.className = 'mw-spot'
  layer.setAttribute('aria-hidden', 'true')
  const voice = label ? spoken('', true) : undefined
  const marked = !target.hasAttribute('data-mw-spot')
  let frame = 0
  let over = false
  let from = target.getBoundingClientRect()
  let radius = Number.parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0
  const place = () => {
    frame = 0
    if (over)
      return
    if (!target.isConnected) {
      end()
      return
    }
    const box = target.getBoundingClientRect()
    if (Math.abs(box.top - from.top) > innerHeight || Math.abs(box.left - from.left) > innerWidth) {
      release()
      return
    }
    layer.style.clipPath = holeAround(box, pad, radius + pad)
  }
  const follow = () => (frame ||= requestAnimationFrame(place))
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(follow) : undefined
  const timer = setTimeout(release, hold)

  function end() {
    if (over)
      return
    over = true
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    sizes?.disconnect()
    removeEventListener('scroll', follow, true)
    removeEventListener('resize', follow)
    removeEventListener('keydown', release, true)
    removeEventListener('pointerdown', release, true)
    layer.remove()
    voice?.remove()
    if (marked)
      target.removeAttribute('data-mw-spot')
    if (lit === end)
      lit = undefined
    onRelease?.()
  }
  /** Lets go with the exit: the page comes back a little faster than it went. */
  function release() {
    if (over || layer.dataset.mwLeaving !== undefined)
      return
    layer.dataset.mwLeaving = ''
    void play(layer, { opacity: [1, 0] }, { duration: Math.round(DURATION.base * 0.6), ease: 'exit', fill: 'forwards' }).finished.then(end)
  }

  if (marked)
    target.setAttribute('data-mw-spot', '')
  if (voice) {
    document.body.append(voice)
    // A live region speaks what changes in it, not what it was born with.
    requestAnimationFrame(() => !over && (voice.textContent = label!))
  }
  if (!calm) {
    layer.style.clipPath = holeAround(from, pad, radius + pad)
    document.body.append(layer)
    play(layer, { opacity: [0, 1] }, { duration: 200 })
    sizes?.observe(target)
  }
  addEventListener('scroll', follow, { capture: true, passive: true })
  addEventListener('resize', follow)
  addEventListener('keydown', release, true)
  addEventListener('pointerdown', release, true)
  // Measured again once the page has settled: the row may still have been on its way in.
  requestAnimationFrame(() => {
    if (over)
      return
    from = target.getBoundingClientRect()
    radius = Number.parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0
    place()
  })
  lit = end
  return end
}

export interface ScrimOptions {
  /** Milliseconds before the waiting mark shows. Work that ends sooner never shows one. Default 300. */
  delay?: number
}

interface Veil {
  timer: ReturnType<typeof setTimeout>
  held: Set<HTMLElement>
  watch?: MutationObserver
  focus: HTMLElement | null
  busy: string | null
  tabbed: boolean
}
const veils = new WeakMap<HTMLElement, Veil>()
const isMark = (el: Element) => el.hasAttribute('data-mw-scrim-mark')

/**
 * Veils a region that is being worked on (`.mw-scrim`): its content dims and cannot be used (`inert`), the region is
 * `aria-busy`, and only after `delay` its `[data-mw-scrim-mark]` child, supplied by the page, shows in the middle.
 * The focus rests on the region meanwhile and returns to where it was when the veil lifts, which happens at once.
 * Children a framework renders during the wait are veiled as they come.
 */
export function scrim(region: HTMLElement, on: boolean, { delay = 300 }: ScrimOptions = {}): void {
  const veil = veils.get(region)
  if (on) {
    if (veil)
      return
    const active = document.activeElement
    const state: Veil = {
      held: new Set(),
      focus: active instanceof HTMLElement && active !== region && region.contains(active) ? active : null,
      busy: region.getAttribute('aria-busy'),
      tabbed: false,
      timer: setTimeout(() => (region.dataset.mwScrim = 'wait'), delay),
    }
    veils.set(region, state)
    if (state.focus) {
      // Inert content cannot keep the focus. It waits on the region itself instead of falling to the page.
      state.tabbed = !region.hasAttribute('tabindex')
      if (state.tabbed)
        region.tabIndex = -1
      region.focus({ preventScroll: true })
    }
    const hold = (el: Element) => {
      if (!(el instanceof HTMLElement) || isMark(el) || el.hasAttribute('inert'))
        return
      el.setAttribute('inert', '')
      state.held.add(el)
    }
    Array.from(region.children).forEach(hold)
    if (typeof MutationObserver === 'function') {
      state.watch = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => node instanceof Element && hold(node))))
      state.watch.observe(region, { childList: true })
    }
    region.dataset.mwScrim = ''
    region.setAttribute('aria-busy', 'true')
    return
  }
  if (!veil)
    return
  veils.delete(region)
  clearTimeout(veil.timer)
  veil.watch?.disconnect()
  veil.held.forEach(el => el.removeAttribute('inert'))
  delete region.dataset.mwScrim
  if (veil.busy === null)
    region.removeAttribute('aria-busy')
  else
    region.setAttribute('aria-busy', veil.busy)
  const waiting = document.activeElement === region
  // The same control, or the one a re-render put in its place under the same id.
  const back = veil.focus?.isConnected ? veil.focus : veil.focus?.id ? document.getElementById(veil.focus.id) : null
  if (waiting && back && region.contains(back))
    back.focus({ preventScroll: true })
  if (!veil.tabbed)
    return
  if (document.activeElement !== region) {
    region.removeAttribute('tabindex')
    return
  }
  // Nothing to return to: the focus stays on the region, and the region stops being a stop once it leaves.
  region.addEventListener('blur', () => !veils.has(region) && region.removeAttribute('tabindex'), { once: true })
}
