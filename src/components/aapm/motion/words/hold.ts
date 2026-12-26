/**
 * Two more words the hand drives. Holding a button down is a confirmation without a dialog; pulling a list down
 * asks for fresh data. Both leave another way open: a second activation for a screen reader, a button for a mouse.
 */
import { spoken } from './aria'
import { release, rubberband } from './gesture'
import { run as animate, DURATION, play } from './play'

export type Stop = () => void

export interface HoldOptions {
  /** How long to hold, in ms. */
  ms?: number
  /** Read to a screen reader with the button. */
  hint?: string
  /** Said after a first activation without holding. */
  again?: string
}

let made = 0

/**
 * Hold to confirm: the button fills while it is held (pointer, Space or Enter) and acts when it is full. Letting go
 * early drains it and nothing happens. A plain click does nothing either, so put the action in `onConfirm`, not in a
 * click handler. An activation that no press came before (a screen reader, voice control) arms the button for five
 * seconds; a second one confirms. The fill is the progress of the user's own press, so it stays in calm mode.
 */
export function holdToConfirm(button: HTMLElement, onConfirm: () => void, options: HoldOptions = {}): Stop {
  const { ms = 900, hint = 'Tahan untuk melanjutkan, atau aktifkan dua kali.', again = 'Aktifkan sekali lagi untuk melanjutkan.' } = options
  const fill = document.createElement('span')
  fill.className = 'mw-hold-fill'
  fill.setAttribute('aria-hidden', 'true')
  const help = spoken(hint)
  help.id = `mw-hold-${++made}`
  const status = spoken('', true)
  const described = button.getAttribute('aria-describedby')
  button.classList.add('mw-hold')
  button.setAttribute('aria-describedby', [described, help.id].filter(Boolean).join(' '))
  button.append(fill, help, status)

  let timer: ReturnType<typeof setTimeout> | undefined
  let armed: ReturnType<typeof setTimeout> | undefined
  let run: Animation | undefined
  let holding = false
  /** A press came before the next click: that click is its end, not an activation of its own. */
  let pressed = false
  const off = () => button.matches(':disabled, [aria-disabled="true"]')
  const disarm = () => {
    clearTimeout(armed)
    armed = undefined
    delete button.dataset.mwArmed
    status.textContent = ''
  }
  function confirm() {
    clearTimeout(timer)
    holding = false
    delete button.dataset.mwHolding
    disarm()
    if (run) {
      animate(fill, { transform: ['scaleX(1)', 'scaleX(1)'], opacity: [1, 0] }, { duration: DURATION.base })
      run.cancel()
      run = undefined
    }
    play(button, { transform: ['scale(0.97)', 'none'] }, { spring: 'pop' })
    onConfirm()
  }
  function begin() {
    if (holding || off())
      return
    holding = true
    button.dataset.mwHolding = ''
    run = animate(fill, { transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: ms, easing: 'linear', fill: 'forwards' })
    timer = setTimeout(confirm, ms)
  }
  function abort() {
    if (!holding)
      return
    holding = false
    clearTimeout(timer)
    delete button.dataset.mwHolding
    const share = run ? Math.min(1, Number(run.currentTime ?? 0) / ms) : 0
    run?.cancel()
    run = undefined
    if (share > 0)
      play(fill, { transform: [`scaleX(${share})`, 'scaleX(0)'] }, { duration: DURATION.exit, ease: 'exit' })
  }
  const press = () => {
    pressed = true
    begin()
  }
  /** After the click that ends this press has had its turn. */
  const lift = () => {
    abort()
    setTimeout(() => (pressed = false), 60)
  }
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0)
      return
    button.setPointerCapture?.(e.pointerId)
    press()
  }
  const move = (e: PointerEvent) => {
    if (!holding)
      return
    const b = button.getBoundingClientRect()
    if (e.clientX < b.left - 12 || e.clientX > b.right + 12 || e.clientY < b.top - 12 || e.clientY > b.bottom + 12)
      abort()
  }
  const isKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter'
  const keydown = (e: KeyboardEvent) => {
    if (!isKey(e))
      return
    e.preventDefault()
    if (!e.repeat)
      press()
  }
  const keyup = (e: KeyboardEvent) => {
    if (!isKey(e))
      return
    e.preventDefault() // Firefox clicks a button when Space comes up
    lift()
  }
  const menu = (e: Event) => holding && e.preventDefault() // a long touch must not open the context menu instead
  const click = (e: MouseEvent) => {
    e.preventDefault()
    if (pressed || off())
      return
    if (armed) {
      confirm()
      return
    }
    button.dataset.mwArmed = ''
    status.textContent = again
    armed = setTimeout(disarm, 5000)
  }
  const events = { pointerdown: down, pointermove: move, pointerup: lift, pointercancel: lift, keydown, keyup, blur: lift, contextmenu: menu, click } as const
  for (const [name, fn] of Object.entries(events))
    button.addEventListener(name, fn as EventListener)
  return () => {
    for (const [name, fn] of Object.entries(events))
      button.removeEventListener(name, fn as EventListener)
    clearTimeout(timer)
    disarm()
    run?.cancel()
    fill.remove()
    help.remove()
    status.remove()
    button.classList.remove('mw-hold')
    delete button.dataset.mwHolding
    if (described)
      button.setAttribute('aria-describedby', described)
    else
      button.removeAttribute('aria-describedby')
  }
}

export interface PullOptions {
  /** How far the mark has to come down, in px, before letting go refreshes. */
  threshold?: number
  /** Your own mark instead of the built-in one; `[data-mw-pull-busy]` inside it shows while refreshing. */
  mark?: HTMLElement
  /** Said while refreshing. */
  label?: string
}

/**
 * Pull to refresh, for touch: at the top of `scroller` a pull brings a mark down against growing resistance; past the
 * threshold, letting go calls `onRefresh` and the mark waits until its promise settles. Only the mark moves, the
 * content stays. A mouse and a keyboard have no pull, so the page needs a refresh button as well.
 */
export function pullToRefresh(scroller: HTMLElement, onRefresh: () => unknown, options: PullOptions = {}): Stop {
  const { threshold = 64, label = 'Memuat ulang' } = options
  const page = scroller === document.documentElement || scroller === document.body
  const host = page ? document.body : scroller
  const root = page ? document.documentElement : scroller
  const own = !options.mark
  const mark = options.mark ?? document.createElement('div')
  if (own) {
    mark.className = 'mw-pull'
    mark.innerHTML = `<svg data-mw-pull-arrow viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5V18M6.5 12.5L12 18L17.5 12.5"/></svg><span data-mw-pull-busy class="aapm-web-ring" aria-hidden="true"></span>`
    host.append(mark)
  }
  mark.setAttribute('role', 'status')
  if (page)
    mark.style.position = 'fixed'
  const positioned = !page && !/absolute|fixed|relative|sticky/.test(getComputedStyle(scroller).position)
  if (positioned)
    scroller.style.position = 'relative'
  const before = root.style.overscrollBehaviorY
  root.style.overscrollBehaviorY = 'contain' // the browser's own pull-to-refresh would reload the whole page

  let startY = 0
  let tracking = false
  let pulling = false
  let busy = false
  let pull = 0
  let run: Stop = () => {}
  const atTop = () => (page ? (document.scrollingElement?.scrollTop ?? 0) : scroller.scrollTop) <= 0
  const set = (v: number) => {
    pull = v
    mark.style.transform = `translateY(${v}px)`
    mark.style.opacity = String(Math.min(1, v / (threshold * 0.5)))
    mark.dataset.state = busy ? 'busy' : v >= threshold ? 'ready' : 'pulling'
  }
  set(0)
  const start = (e: TouchEvent) => {
    tracking = !busy && e.touches.length === 1 && atTop()
    if (tracking) {
      startY = e.touches[0]!.clientY
      run()
    }
  }
  const move = (e: TouchEvent) => {
    if (!tracking)
      return
    const dy = e.touches[0]!.clientY - startY
    if (!pulling) {
      // A move up, or a list that is no longer at its top, is ordinary scrolling.
      if (dy < 0 || !atTop()) {
        tracking = false
        return
      }
      if (dy < 8)
        return
      pulling = true
    }
    if (e.cancelable)
      e.preventDefault()
    set(rubberband(Math.max(0, dy - 8), threshold * 4, 0.8))
  }
  async function end() {
    tracking = false
    if (!pulling)
      return
    pulling = false
    if (pull < threshold) {
      run = release(pull, 0, 0, set, 'snap').stop
      return
    }
    busy = true
    set(pull)
    mark.setAttribute('aria-label', label)
    run = release(pull, threshold * 0.8, 0, set, 'sheet').stop
    try {
      await onRefresh()
    }
    finally {
      busy = false
      mark.removeAttribute('aria-label')
      run()
      run = release(pull, 0, 0, set, 'snap').stop
    }
  }
  const target: HTMLElement | Window = page ? window : scroller
  const listen = target.addEventListener.bind(target) as (name: string, fn: (e: any) => void, options?: AddEventListenerOptions) => void
  listen('touchstart', start, { passive: true })
  listen('touchmove', move, { passive: false })
  listen('touchend', end)
  listen('touchcancel', end)
  return () => {
    for (const [name, fn] of [['touchstart', start], ['touchmove', move], ['touchend', end], ['touchcancel', end]] as const)
      target.removeEventListener(name, fn as EventListener)
    run()
    root.style.overscrollBehaviorY = before
    if (positioned)
      scroller.style.position = ''
    if (own)
      mark.remove()
    mark.style.transform = mark.style.opacity = mark.style.position = ''
    mark.removeAttribute('role')
    delete mark.dataset.state
  }
}
