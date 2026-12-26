/**
 * Words that keep time: a countdown, a toast that leaves by itself, a headline that turns through its words, the line
 * that says a page is on its way. Each reads the clock instead of counting ticks, so a sleeping tab cannot make it lie.
 */
import { spoken } from './aria'
import { run as animate, DURATION, EASE, isCalm, play } from './play'

export type Stop = () => void

/**
 * Counts down to zero: the whole seconds left go into `[data-mw-seconds]` (or the element itself), and a
 * `[data-mw-ring]` stroke with `pathLength="1"` empties with it. For "send the code again in 30 s", an undo window, a
 * session about to end. The figure and the ring are information, so they keep running in calm mode.
 */
export function countdown(el: HTMLElement, seconds: number, onDone?: () => void): { stop: Stop, restart: (seconds?: number) => void } {
  const ring = el.querySelector<SVGElement>('[data-mw-ring]')
  const out = el.querySelector<HTMLElement>('[data-mw-seconds]') ?? (ring ? null : el)
  let total = seconds
  let deadline = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let run: Animation | undefined
  if (!el.hasAttribute('role'))
    el.setAttribute('role', 'timer')
  function tick() {
    clearTimeout(timer)
    const left = Math.max(0, deadline - performance.now())
    if (out)
      out.textContent = String(Math.ceil(left / 1000 - 1e-6))
    if (left <= 0) {
      el.dataset.mwDone = ''
      onDone?.()
      return
    }
    timer = setTimeout(tick, (left % 1000 || 1000) + 4)
  }
  function start(from: number) {
    total = from
    deadline = performance.now() + from * 1000
    delete el.dataset.mwDone
    run?.cancel()
    run = ring ? animate(ring, { strokeDashoffset: [0, 1] }, { duration: from * 1000, easing: 'linear', fill: 'forwards' }) : undefined
    tick()
  }
  const wake = () => !document.hidden && timer !== undefined && deadline > performance.now() && tick()
  document.addEventListener('visibilitychange', wake)
  start(seconds)
  return {
    restart: (from = total) => start(from),
    stop() {
      clearTimeout(timer)
      timer = undefined
      run?.cancel()
      document.removeEventListener('visibilitychange', wake)
    },
  }
}

/**
 * Calls `onDone` when the `.mw-timer` bar in `el` has run out. The bar is the clock: while the pointer or the focus
 * rests on its `.mw-timed` parent both stand still, so what is shown and what happens can never disagree.
 */
export function whenTimed(el: HTMLElement, onDone: () => void): Stop {
  const bar = el.matches('.mw-timer') ? el : el.querySelector<HTMLElement>('.mw-timer')
  const style = bar && getComputedStyle(bar)
  let timer: ReturnType<typeof setTimeout> | undefined
  const end = (e: AnimationEvent) => e.target === bar && e.animationName.startsWith('mw-timer') && onDone()
  // A page may shorten every animation under reduced motion: then the bar is no clock either.
  const runs = style ? Number.parseFloat(style.animationDuration) * (style.animationDuration.endsWith('ms') ? 1 : 1000) : 0
  if (bar && style?.animationName && style.animationName !== 'none' && runs >= 100) {
    bar.addEventListener('animationend', end)
  }
  else {
    // No stylesheet, no clock: what was promised to leave still leaves.
    const time = style?.getPropertyValue('--mw-time').trim() ?? ''
    const ms = Number.parseFloat(time) * (time.endsWith('ms') ? 1 : 1000)
    timer = setTimeout(onDone, ms > 0 ? ms : 6000)
  }
  return () => {
    clearTimeout(timer)
    bar?.removeEventListener('animationend', end)
  }
}

/**
 * One place in a headline turns through `words`: the old one leaves upward, the next rises in, the line follows its
 * width. It rests while the pointer or the focus is on it, while it is off screen and in a hidden tab, and it stops on
 * the first word after `rounds` turns: nothing moves forever. A screen reader gets all words at once.
 */
export function rotateWords(el: HTMLElement, words: string[], { every = 2600, rounds = 2 }: { every?: number, rounds?: number } = {}): Stop {
  if (words.length < 2)
    return () => {}
  const original = [...el.childNodes]
  const slot = document.createElement('span')
  slot.setAttribute('aria-hidden', 'true')
  slot.style.cssText = 'position:relative;display:inline-block;white-space:nowrap;vertical-align:bottom'
  const now = document.createElement('span')
  now.style.display = 'inline-block'
  now.textContent = words[0]!
  slot.append(now)
  el.replaceChildren(slot, spoken(words.join(', ')))

  let at = 0
  let turns = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let held = false
  let seen = true
  function swap(text: string) {
    const from = slot.getBoundingClientRect().width
    const old = now.textContent
    now.textContent = text
    if (isCalm()) {
      play(now, {}, { calm: 'in' })
      return
    }
    const ghost = document.createElement('span')
    ghost.textContent = old
    ghost.style.cssText = 'position:absolute;inset-inline-start:0;top:0;pointer-events:none'
    slot.append(ghost)
    void play(ghost, { opacity: [1, 0], transform: ['none', 'translateY(-55%)'] }, { duration: DURATION.exit, ease: 'exit', fill: 'forwards' }).finished.then(() => ghost.remove())
    play(now, { opacity: [0, 1], transform: ['translateY(55%)', 'none'] }, { spring: 'settle', delay: 60 })
    play(slot, { width: [`${from}px`, `${slot.getBoundingClientRect().width}px`] }, { duration: DURATION.travel, ease: EASE.emphasis })
  }
  const waiting = () => held || !seen || document.hidden || turns >= rounds
  function kick() {
    if (timer === undefined && !waiting())
      timer = setTimeout(next, every)
  }
  function next() {
    timer = undefined
    if (waiting())
      return
    at = (at + 1) % words.length
    if (at === 0)
      turns++
    swap(words[at]!)
    kick()
  }
  const hold = () => (held = true)
  const free = () => {
    held = false
    kick()
  }
  const view = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(([entry]) => {
        seen = !!entry?.isIntersecting
        kick()
      })
    : undefined
  view?.observe(el)
  const events = { pointerenter: hold, pointerleave: free, focusin: hold, focusout: free } as const
  for (const [name, fn] of Object.entries(events))
    el.addEventListener(name, fn)
  document.addEventListener('visibilitychange', kick)
  kick()
  return () => {
    clearTimeout(timer)
    view?.disconnect()
    for (const [name, fn] of Object.entries(events))
      el.removeEventListener(name, fn)
    document.removeEventListener('visibilitychange', kick)
    el.replaceChildren(...original)
  }
}

/**
 * The thin line that says the next page is on its way (`.mw-route`). `start()` shows it only after `delay`, so a page
 * that answers at once shows nothing; then it creeps forward without ever arriving, on the compositor. `done()` runs
 * it out and fades it. In calm mode it is a still line for as long as the wait lasts.
 */
export function routeProgress(bar: HTMLElement, { delay = 150 }: { delay?: number } = {}): { start: () => void, done: () => void, stop: Stop } {
  let wait: ReturnType<typeof setTimeout> | undefined
  let run: Animation | undefined
  let loading = false
  const still = (share: number) => ({ transform: `scaleX(${share})`, opacity: 1 })
  function start() {
    if (loading)
      return
    loading = true
    wait = setTimeout(() => {
      bar.dataset.mwLoading = ''
      if (!isCalm())
        run = animate(bar, [still(0), { ...still(0.55), offset: 0.08 }, { ...still(0.8), offset: 0.3 }, still(0.94)], { duration: 15000, easing: 'linear', fill: 'forwards' })
    }, delay)
  }
  function end(finish: boolean) {
    if (!loading)
      return
    loading = false
    clearTimeout(wait)
    // Answered before the line was due: nothing was shown, so there is nothing to finish.
    if (bar.dataset.mwLoading === undefined)
      return
    delete bar.dataset.mwLoading
    const share = run ? Number(getComputedStyle(bar).transform.match(/matrix\(([^,]+)/)?.[1] ?? 0) : 0
    run?.cancel()
    run = undefined
    if (finish && share)
      animate(bar, [still(share), { ...still(1), offset: 0.55 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 380, easing: EASE.out })
  }
  return { start, done: () => end(true), stop: () => end(false) }
}
