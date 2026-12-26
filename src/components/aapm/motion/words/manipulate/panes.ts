import { drag, release, rubberband } from '../gesture'
import { isCalm } from '../play'
import { claim, keep } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface WheelPickerOptions {
  /** Which option starts in the middle: its index. */
  start?: number
  label?: string
  /** After the wheel has come to rest. `value` is `data-value`, or the text. */
  onChange?: (value: string, index: number) => void
}
/**
 * A column that is turned like a wheel. The browser scrolls and snaps; the option resting in the middle is the chosen
 * one, and its neighbours grow smaller with their distance (`--mw-far`, written only while it scrolls). Arrows, Home,
 * End and typing the first letters work on the focused list, and a press brings an option to the middle.
 */
export function wheelPicker(list: HTMLElement, options: WheelPickerOptions = {}): Stop {
  claim(list, 'wheel-picker')
  const marks = marker()
  const rows = () => [...list.children] as HTMLElement[]
  let at = -1
  let told = options.start ?? 0
  let frame = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let typed = ''
  let typing: ReturnType<typeof setTimeout> | undefined
  const id = `mw-wheel-${Math.random().toString(36).slice(2, 7)}`

  marks.set(list, 'role', 'listbox')
  marks.set(list, 'tabindex', '0')
  if (options.label && !list.hasAttribute('aria-label'))
    marks.set(list, 'aria-label', options.label)
  rows().forEach((row, i) => {
    marks.set(row, 'role', 'option')
    if (!row.id)
      marks.set(row, 'id', `${id}-${i}`)
  })
  const topOf = (row: HTMLElement) => row.offsetTop + row.offsetHeight / 2 - list.clientHeight / 2
  function to(index: number, smooth = true) {
    const row = rows()[Math.max(0, Math.min(rows().length - 1, index))]
    if (row)
      list.scrollTo({ top: topOf(row), behavior: smooth && !isCalm() ? 'smooth' : 'instant' })
  }
  function read() {
    frame = 0
    const all = rows()
    const size = all[0]?.offsetHeight || 1
    let near = 0
    let least = Infinity
    const still = isCalm()
    all.forEach((row, i) => {
      const far = Math.abs(topOf(row) - list.scrollTop) / size
      if (far < least) {
        least = far
        near = i
      }
      if (still)
        row.style.removeProperty('--mw-far')
      else
        row.style.setProperty('--mw-far', String(+Math.min(2.5, far).toFixed(3)))
    })
    if (near === at)
      return
    at = near
    all.forEach((row, i) => marks.set(row, 'aria-selected', String(i === at)))
    marks.set(list, 'aria-activedescendant', all[at]!.id)
  }
  function settled() {
    clearTimeout(timer)
    if (at === told || at < 0)
      return
    told = at
    const row = rows()[at]!
    options.onChange?.(row.dataset.value ?? row.textContent!.trim(), at)
  }
  const scroll = () => {
    frame ||= requestAnimationFrame(read)
    clearTimeout(timer)
    timer = setTimeout(settled, 140)
  }
  const press = (event: Event) => {
    const index = rows().findIndex(row => row.contains(event.target as Node))
    if (index >= 0)
      to(index)
  }
  const key = (event: KeyboardEvent) => {
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows().length - 1, PageDown: at + 3, PageUp: at - 3 }[event.key]
    if (next !== undefined) {
      event.preventDefault()
      to(next)
      return
    }
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey)
      return
    clearTimeout(typing)
    typed += event.key.toLowerCase()
    typing = setTimeout(() => (typed = ''), 600)
    const found = rows().findIndex(row => row.textContent!.trim().toLowerCase().startsWith(typed))
    if (found >= 0) {
      event.preventDefault()
      to(found)
    }
  }
  list.addEventListener('scroll', scroll, { passive: true })
  list.addEventListener('click', press)
  list.addEventListener('keydown', key)
  to(told, false)
  read()
  return keep(list, 'wheel-picker', () => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    clearTimeout(typing)
    list.removeEventListener('scroll', scroll)
    list.removeEventListener('click', press)
    list.removeEventListener('keydown', key)
    for (const row of rows()) {
      row.style.removeProperty('--mw-far')
      if (!row.getAttribute('style'))
        row.removeAttribute('style')
    }
    marks.restore()
  })
}

export interface SwipePanesOptions {
  start?: number
  onChange?: (index: number) => void
}
/**
 * Panes side by side in a track. A sideways drag moves them with the finger, gives way softly at both ends, and lets
 * go to the neighbour when it passed a third of the way or was quick. The parent gets `--mw-pane`, the place between
 * the panes as a number, for an indicator that moves along. Panes out of view are `inert`.
 */
export function swipePanes(track: HTMLElement, options: SwipePanesOptions = {}): { stop: Stop, goTo: (index: number) => void } {
  claim(track, 'swipe-tabs')
  const root = track.parentElement!
  const marks = marker()
  const styled = [track.hasAttribute('style'), root.hasAttribute('style')]
  let at = options.start ?? 0
  let x = 0
  let gone: { stop: Stop } | undefined
  const count = () => track.children.length
  const width = () => root.clientWidth || 1
  function put(offset: number) {
    x = offset
    track.style.transform = offset ? `translateX(${offset}px)` : ''
    root.style.setProperty('--mw-pane', String(+(-offset / width()).toFixed(4)))
  }
  /** At rest the place is a share of the width, so a window that changes size needs no script. */
  function rest() {
    track.style.transform = at ? `translateX(${-at * 100}%)` : ''
    root.style.setProperty('--mw-pane', String(at))
    x = -at * width()
  }
  function mark() {
    ;[...track.children].forEach((pane, i) => marks.set(pane, 'inert', i === at ? null : ''))
  }
  function goTo(index: number, velocity = 0) {
    const next = Math.max(0, Math.min(count() - 1, index))
    gone?.stop()
    const changed = next !== at
    at = next
    mark()
    const run = gone = release(x, -at * width(), velocity, put)
    void run.finished.then(() => gone === run && rest())
    if (changed)
      options.onChange?.(at)
  }
  let from = 0
  const stopDrag = drag(track, {
    axis: 'x',
    onStart: () => {
      gone?.stop()
      gone = undefined
      from = x
    },
    onMove: (delta) => {
      const low = -(count() - 1) * width()
      const want = from + delta
      put(want > 0 ? rubberband(want, width()) : want < low ? low + rubberband(want - low, width()) : want)
    },
    onEnd: (delta, velocity) => {
      const far = Math.abs(delta) > width() * 0.35 || Math.abs(velocity) > 450
      goTo(at + (far ? -Math.sign(delta) : 0), velocity)
    },
  })
  mark()
  rest()
  return {
    goTo: index => goTo(index),
    stop: keep(track, 'swipe-tabs', () => {
      stopDrag()
      gone?.stop()
      gone = undefined
      track.style.transform = ''
      root.style.removeProperty('--mw-pane')
      ;[track, root].forEach((el, i) => !styled[i] && !el.getAttribute('style') && el.removeAttribute('style'))
      marks.restore()
    }),
  }
}

export interface SwipeBackOptions {
  /** The page underneath: it follows at a third of the way. */
  under?: HTMLElement
  /** Width of the edge that starts it, in px. */
  edge?: number
}
/**
 * A page that is pushed back from its left edge. It follows the finger, the page underneath comes along more slowly;
 * let go past 40 % or quickly it leaves and `onBack` runs, otherwise it springs home. The back button stays: this is
 * only a second way.
 */
export function swipeBack(page: HTMLElement, onBack: () => void, options: SwipeBackOptions = {}): Stop {
  claim(page, 'swipe-back')
  const { under, edge = 24 } = options
  const strip = document.createElement('span')
  strip.className = 'mw-back-edge'
  strip.setAttribute('aria-hidden', 'true')
  strip.style.width = `${edge}px`
  page.append(strip)
  let gone: { stop: Stop } | undefined
  let x = 0
  function put(next: number) {
    x = Math.max(0, next)
    const width = page.offsetWidth || 1
    page.style.transform = x ? `translateX(${x}px)` : ''
    if (under)
      under.style.transform = x ? `translateX(${-(1 - Math.min(1, x / width)) * width * 0.3}px)` : ''
  }
  const stopDrag = drag(page, {
    axis: 'x',
    handle: strip,
    onStart: () => {
      gone?.stop()
      page.setAttribute('data-mw-dragging', '')
    },
    onMove: put,
    onEnd: (delta, velocity) => {
      const width = page.offsetWidth
      const leaves = velocity > -100 && (delta > width * 0.4 || velocity > 500)
      const run = gone = release(x, leaves ? width : 0, velocity, put)
      void run.finished.then(() => {
        if (gone !== run)
          return
        gone = undefined
        page.removeAttribute('data-mw-dragging')
        if (leaves)
          onBack()
        put(0)
      })
    },
  })
  return keep(page, 'swipe-back', () => {
    stopDrag()
    const run = gone
    gone = undefined
    run?.stop()
    strip.remove()
    put(0)
    page.removeAttribute('data-mw-dragging')
    for (const el of [page, under]) {
      if (el && !el.getAttribute('style'))
        el.removeAttribute('style')
    }
  })
}
