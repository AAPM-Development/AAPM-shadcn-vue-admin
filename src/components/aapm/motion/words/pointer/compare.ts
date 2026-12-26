import type { Playing } from '../play'

import { isCalm, play } from '../play'
import { claim, keep } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface CompareOptions {
  /** Where the divider starts, 0 to 100. */
  at?: number
  /** Name of the handle, and what it says: "62% sesudah". */
  label?: string
  say?: (percent: number) => string
  onChange?: (percent: number) => void
}
/**
 * Two pictures on top of each other with a divider between them. Dragging anywhere on the picture moves it, the handle
 * is a slider for the keyboard (arrows 2 %, with Shift 10 %, Home, End), and a double click brings it back to the
 * middle. One number, `--mw-at`, drives the clip of the upper picture and the place of the handle.
 */
export function compare(root: HTMLElement, options: CompareOptions = {}): Stop {
  claim(root, 'compare')
  const say = options.say ?? (percent => `${percent}% sesudah`)
  const handle = root.querySelector<HTMLElement>('[data-mw-handle]')
  if (!handle)
    return () => {}
  const marks = marker()
  const styled = root.hasAttribute('style')
  let at = options.at ?? 50
  let pointer: number | undefined
  let glide: number | undefined

  function set(next: number, tell = true) {
    at = Math.max(0, Math.min(100, next))
    root.style.setProperty('--mw-at', String(+at.toFixed(2)))
    const percent = Math.round(at)
    marks.set(handle!, 'aria-valuenow', String(percent))
    marks.set(handle!, 'aria-valuetext', say(percent))
    if (tell)
      options.onChange?.(percent)
  }
  for (const [name, value] of Object.entries({ 'role': 'slider', 'tabindex': '0', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-orientation': 'horizontal' }))
    marks.set(handle, name, value)
  if (!handle.hasAttribute('aria-label'))
    marks.set(handle, 'aria-label', options.label ?? 'Geser untuk membandingkan')
  set(at, false)

  const from = (event: PointerEvent) => {
    const box = root.getBoundingClientRect()
    set((event.clientX - box.left) / box.width * 100)
  }
  const rest = () => {
    if (glide !== undefined)
      cancelAnimationFrame(glide)
    glide = undefined
  }
  const down = (event: PointerEvent) => {
    if (event.button > 0 || pointer !== undefined)
      return
    rest()
    pointer = event.pointerId
    root.setPointerCapture?.(pointer)
    root.setAttribute('data-mw-dragging', '')
    // A finger may be about to scroll the page: it moves the divider only once it goes sideways.
    if (event.pointerType !== 'touch')
      from(event)
  }
  const move = (event: PointerEvent) => event.pointerId === pointer && from(event)
  const up = (event: PointerEvent) => {
    if (event.pointerId !== pointer)
      return
    pointer = undefined
    root.removeAttribute('data-mw-dragging')
  }
  const key = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 2
    const next = { ArrowLeft: at - step, ArrowDown: at - step, ArrowRight: at + step, ArrowUp: at + step, Home: 0, End: 100 }[event.key]
    if (next === undefined)
      return
    event.preventDefault()
    rest()
    set(next)
  }
  /** Back to the middle. The number itself moves, because two things on the page follow it. */
  const centre = () => {
    rest()
    if (isCalm()) {
      set(50)
      return
    }
    const start = at
    const began = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / 320)
      set(start + (50 - start) * (1 - (1 - t) ** 4))
      glide = t < 1 ? requestAnimationFrame(step) : undefined
    }
    glide = requestAnimationFrame(step)
  }
  root.addEventListener('pointerdown', down)
  root.addEventListener('pointermove', move)
  root.addEventListener('pointerup', up)
  root.addEventListener('pointercancel', up)
  root.addEventListener('dblclick', centre)
  handle.addEventListener('keydown', key)
  return keep(root, 'compare', () => {
    rest()
    root.removeEventListener('pointerdown', down)
    root.removeEventListener('pointermove', move)
    root.removeEventListener('pointerup', up)
    root.removeEventListener('pointercancel', up)
    root.removeEventListener('dblclick', centre)
    handle.removeEventListener('keydown', key)
    root.removeAttribute('data-mw-dragging')
    root.style.removeProperty('--mw-at')
    if (!styled && !root.getAttribute('style'))
      root.removeAttribute('style')
    marks.restore()
  })
}

export interface LensOptions {
  zoom?: number
  /** Across, in px. */
  size?: number
}
/**
 * A round magnifier over a picture. It follows the pointer, a pressed finger (and then sits above it), and the arrow
 * keys while the picture has the focus; Escape puts it away. `data-zoom-src` names a sharper file.
 */
export function lens(img: HTMLImageElement, options: LensOptions = {}): Stop {
  claim(img, 'lens')
  const { zoom = 2, size = 128 } = options
  const marks = marker()
  const glass = document.createElement('span')
  glass.className = 'mw-lens'
  glass.setAttribute('aria-hidden', 'true')
  glass.style.width = glass.style.height = `${size}px`
  const inner = document.createElement('span')
  glass.append(inner)
  let run: Playing | undefined
  let x = 0.5
  let y = 0.5
  marks.set(img, 'tabindex', '0')

  function place(lift = 0) {
    const box = img.getBoundingClientRect()
    glass.style.translate = `${box.left + x * box.width - size / 2}px ${box.top + y * box.height - size / 2 - lift}px`
    Object.assign(inner.style, {
      width: `${box.width}px`,
      height: `${box.height}px`,
      backgroundImage: `url("${encodeURI(decodeURI(img.dataset.zoomSrc ?? (img.currentSrc || img.src))).replaceAll('"', '%22')}")`,
      transform: `translate(${size / 2 - x * box.width * zoom}px, ${size / 2 - y * box.height * zoom}px) scale(${zoom})`,
    })
  }
  function show(lift = 0) {
    if (!glass.isConnected) {
      document.body.append(glass)
      place(lift)
      run?.cancel()
      run = play(glass, { opacity: [0, 1], scale: ['0.7', '1'] }, { duration: 180, calm: 'in' })
    }
    place(lift)
  }
  function hide() {
    if (!glass.isConnected)
      return
    run?.cancel()
    const going = run = play(glass, { opacity: [1, 0], scale: ['1', '0.8'] }, { duration: 110, ease: 'exit', calm: 'out', fill: 'forwards' })
    void going.finished.then(() => {
      if (run === going) {
        glass.remove()
        going.cancel()
      }
    })
  }
  const at = (event: PointerEvent) => {
    const box = img.getBoundingClientRect()
    x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
    y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height))
  }
  const move = (event: PointerEvent) => {
    if (event.pointerType === 'touch' && !img.hasPointerCapture?.(event.pointerId))
      return
    at(event)
    show(event.pointerType === 'touch' ? size * 0.75 : 0)
  }
  const down = (event: PointerEvent) => {
    if (event.pointerType !== 'touch')
      return
    img.setPointerCapture?.(event.pointerId)
    at(event)
    show(size * 0.75)
  }
  const key = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      hide()
      return
    }
    const step = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[event.key]
    if (!step)
      return
    event.preventDefault()
    x = Math.max(0, Math.min(1, x + step[0]!))
    y = Math.max(0, Math.min(1, y + step[1]!))
    show()
  }
  const listeners: [string, EventListener][] = [['pointermove', move as EventListener], ['pointerdown', down as EventListener], ['pointerup', event => (event as PointerEvent).pointerType === 'touch' && hide()], ['pointerleave', hide], ['pointercancel', hide], ['keydown', key as EventListener], ['blur', hide]]
  for (const [name, listen] of listeners)
    img.addEventListener(name, listen)
  addEventListener('scroll', hide, { capture: true, passive: true })
  return keep(img, 'lens', () => {
    for (const [name, listen] of listeners)
      img.removeEventListener(name, listen)
    removeEventListener('scroll', hide, { capture: true })
    run?.cancel()
    glass.remove()
    marks.restore()
  })
}
