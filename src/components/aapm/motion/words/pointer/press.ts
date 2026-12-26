import { run as clock } from '../play'
import { claim, keep } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface SplitterOptions {
  /** Smallest and largest size of the first pane, in px. */
  min?: number
  max?: number
  /** Where it starts, and where a double click brings it back to. Default: the size it has. */
  start?: number
  label?: string
  /** Remembers the size in localStorage under this key. */
  storageKey?: string
  onChange?: (size: number) => void
}
/**
 * The divider between two panes. It writes one number, `--mw-split` in px, on its parent; the page uses it for the
 * first pane (`grid-template-columns: var(--mw-split) auto 1fr`). Drag it, or focus it and press the arrows (16 px, with
 * Shift 64), Home, End; a double click or Enter puts it back.
 */
export function splitter(handle: HTMLElement, options: SplitterOptions = {}): Stop {
  claim(handle, 'splitter')
  const parent = handle.parentElement!
  const pane = handle.previousElementSibling
  const { min = 120, max = 480, storageKey } = options
  const marks = marker()
  const styled = parent.hasAttribute('style')
  const start = options.start ?? Math.round(pane?.getBoundingClientRect().width ?? min)
  let size = start
  let drag: { id: number, x: number, from: number } | undefined
  let frame = 0

  try {
    size = Number(storageKey && localStorage.getItem(storageKey)) || start
  }
  catch {
    // Private mode: it starts where it always does.
  }
  const write = () => {
    frame = 0
    parent.style.setProperty('--mw-split', `${size}px`)
    marks.set(handle, 'aria-valuenow', String(size))
  }
  function set(next: number, later = false) {
    size = Math.round(Math.max(min, Math.min(max, next)))
    if (later)
      frame ||= requestAnimationFrame(write)
    else
      write()
  }
  function commit() {
    options.onChange?.(size)
    try {
      if (storageKey)
        localStorage.setItem(storageKey, String(size))
    }
    catch {
      // A full store only means it is not remembered.
    }
  }
  for (const [name, value] of Object.entries({ 'role': 'separator', 'tabindex': '0', 'aria-orientation': 'vertical', 'aria-valuemin': String(min), 'aria-valuemax': String(max), 'aria-label': handle.getAttribute('aria-label') ?? options.label ?? 'Geser batas panel' }))
    marks.set(handle, name, value)
  set(size)

  const way = () => getComputedStyle(parent).direction === 'rtl' ? -1 : 1
  const down = (event: PointerEvent) => {
    if (event.button > 0 || drag)
      return
    event.preventDefault() // no text selection while dragging
    handle.focus({ preventScroll: true })
    handle.setPointerCapture?.(event.pointerId)
    handle.setAttribute('data-mw-dragging', '')
    drag = { id: event.pointerId, x: event.clientX, from: size }
  }
  const move = (event: PointerEvent) => drag?.id === event.pointerId && set(drag.from + (event.clientX - drag.x) * way(), true)
  const up = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId)
      return
    const changed = drag.from !== size
    drag = undefined
    handle.removeAttribute('data-mw-dragging')
    if (changed)
      commit()
  }
  const back = () => {
    set(start)
    commit()
  }
  const key = (event: KeyboardEvent) => {
    const step = (event.shiftKey ? 64 : 16) * way()
    const next = { ArrowLeft: size - step, ArrowRight: size + step, Home: min, End: max, Enter: start }[event.key]
    if (next === undefined)
      return
    event.preventDefault()
    set(next)
    commit()
  }
  handle.addEventListener('pointerdown', down)
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', up)
  handle.addEventListener('pointercancel', up)
  handle.addEventListener('dblclick', back)
  handle.addEventListener('keydown', key)
  return keep(handle, 'splitter', () => {
    cancelAnimationFrame(frame)
    handle.removeEventListener('pointerdown', down)
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', up)
    handle.removeEventListener('pointercancel', up)
    handle.removeEventListener('dblclick', back)
    handle.removeEventListener('keydown', key)
    handle.removeAttribute('data-mw-dragging')
    parent.style.removeProperty('--mw-split')
    if (!styled && !parent.getAttribute('style'))
      parent.removeAttribute('style')
    marks.restore()
  })
}

/**
 * The label of a number field is a handle: dragging it sideways changes the value one `step` per 4 px, ten times
 * faster with Shift, ten times finer with Alt, within `min` and `max`. The field sends `input` on the way and `change`
 * at the end. A press without movement focuses the field, as a label does.
 */
export function scrubNumber(label: HTMLElement, input: HTMLInputElement): Stop {
  claim(label, 'scrub-number')
  let drag: { id: number, x: number, from: number, moved: boolean } | undefined
  let swallow = false
  const tell = (name: string) => input.dispatchEvent(new Event(name, { bubbles: true }))
  const down = (event: PointerEvent) => {
    if (event.button > 0 || drag || input.disabled || input.readOnly)
      return
    drag = { id: event.pointerId, x: event.clientX, from: Number(input.value) || 0, moved: false }
    label.setPointerCapture?.(event.pointerId)
  }
  const move = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId)
      return
    const far = event.clientX - drag.x
    if (!drag.moved && Math.abs(far) < 4)
      return
    drag.moved = true
    label.setAttribute('data-mw-dragging', '')
    const step = Number(input.step) || 1
    const size = step * (event.shiftKey ? 10 : event.altKey ? 0.1 : 1)
    const digits = Math.max(0, ...[size, step].map(n => (String(+n.toFixed(6)).split('.')[1] ?? '').length))
    const raw = drag.from + Math.trunc(far / 4) * size
    const next = String(Number(Math.max(input.min === '' ? -Infinity : Number(input.min), Math.min(input.max === '' ? Infinity : Number(input.max), raw)).toFixed(digits)))
    if (next === input.value)
      return
    input.value = next
    tell('input')
  }
  const up = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId)
      return
    const { moved, from } = drag
    drag = undefined
    label.removeAttribute('data-mw-dragging')
    swallow = moved
    setTimeout(() => (swallow = false))
    if (moved && Number(input.value) !== from)
      tell('change')
  }
  // The click that ends a drag would focus the field and open the keyboard of a phone.
  const click = (event: Event) => swallow && event.preventDefault()
  label.addEventListener('pointerdown', down)
  label.addEventListener('pointermove', move)
  label.addEventListener('pointerup', up)
  label.addEventListener('pointercancel', up)
  label.addEventListener('click', click)
  label.setAttribute('data-mw-scrub', '')
  return keep(label, 'scrub-number', () => {
    label.removeEventListener('pointerdown', down)
    label.removeEventListener('pointermove', move)
    label.removeEventListener('pointerup', up)
    label.removeEventListener('pointercancel', up)
    label.removeEventListener('click', click)
    label.removeAttribute('data-mw-scrub')
    label.removeAttribute('data-mw-dragging')
  })
}

export interface LongPressOptions {
  /** How long the finger has to rest, in ms. */
  ms?: number
  /** How far it may slip, in px. */
  slip?: number
}
/**
 * A finger that rests on something. A ring fills at the fingertip and `onLongPress` runs when it is full. The right
 * mouse button, Shift+F10 and the menu key do the same at once, so it is never the only way.
 */
export function longPress(el: HTMLElement, onLongPress: (point: { x: number, y: number }) => void, options: LongPressOptions = {}): Stop {
  claim(el, 'long-press')
  const { ms = 500, slip = 10 } = options
  let held: { id: number, x: number, y: number } | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let ring: HTMLElement | undefined
  let fired = 0

  function cancel() {
    clearTimeout(timer)
    held = undefined
    ring?.remove()
    ring = undefined
  }
  const down = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' || !event.isPrimary)
      return
    cancel()
    const point = held = { id: event.pointerId, x: event.clientX, y: event.clientY }
    ring = document.createElement('span')
    ring.className = 'mw-press-ring'
    ring.setAttribute('aria-hidden', 'true')
    ring.style.left = `${point.x}px`
    ring.style.top = `${point.y}px`
    ring.innerHTML = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" pathLength="1"/></svg>'
    document.body.append(ring)
    // A measure of the time that is left, so it runs in calm mode too.
    clock(ring.querySelector('circle')!, { strokeDashoffset: [1, 0] }, { duration: ms, easing: 'linear', fill: 'forwards' })
    timer = setTimeout(() => {
      cancel()
      fired = performance.now()
      navigator.vibrate?.(10)
      onLongPress({ x: point.x, y: point.y })
    }, ms)
  }
  const move = (event: PointerEvent) => held?.id === event.pointerId && Math.hypot(event.clientX - held.x, event.clientY - held.y) > slip && cancel()
  const recent = () => fired > 0 && performance.now() - fired < 800
  const click = (event: Event) => {
    if (!recent())
      return
    fired = 0
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  const menu = (event: MouseEvent) => {
    event.preventDefault()
    // Android sends this event for its own long press: the ring is already on its way.
    if (held || recent())
      return
    const box = el.getBoundingClientRect()
    const byKey = event.clientX === 0 && event.clientY === 0
    onLongPress(byKey ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: event.clientX, y: event.clientY })
  }
  el.setAttribute('data-mw-long-press', '')
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', cancel)
  el.addEventListener('pointercancel', cancel)
  el.addEventListener('click', click, true)
  el.addEventListener('contextmenu', menu)
  return keep(el, 'long-press', () => {
    cancel()
    el.removeAttribute('data-mw-long-press')
    el.removeEventListener('pointerdown', down)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', cancel)
    el.removeEventListener('pointercancel', cancel)
    el.removeEventListener('click', click, true)
    el.removeEventListener('contextmenu', menu)
  })
}
