import { release } from '../gesture'
import { claim, keep } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface PanZoomOptions {
  max?: number
  label?: string
  onChange?: (scale: number) => void
}
/**
 * A plan that is looked at closely. Ctrl and the wheel (a pinch on a trackpad) or two fingers zoom around the place
 * they point at, a drag moves the plan, and a double press switches between whole and twice as large. The focused
 * viewport takes `+`, `-`, `0` and the arrows. The plan never leaves its frame, and at its own size a finger on it still
 * scrolls the page.
 */
export function panZoom(viewport: HTMLElement, content: HTMLElement, options: PanZoomOptions = {}): { stop: Stop, reset: () => void, zoomTo: (scale: number) => void } {
  claim(viewport, 'pan-zoom')
  const max = options.max ?? 4
  const marks = marker()
  const own = { transform: content.style.transform, origin: content.style.transformOrigin, touch: viewport.style.touchAction }
  let x = 0
  let y = 0
  let scale = 1
  let gone: { stop: Stop } | undefined
  const fingers = new Map<number, { x: number, y: number }>()
  let tap: { at: number, x: number, y: number } | undefined
  let travelled = 0
  marks.set(viewport, 'tabindex', '0')
  marks.set(viewport, 'role', 'group')
  if (!viewport.hasAttribute('aria-label'))
    marks.set(viewport, 'aria-label', options.label ?? 'Denah, perbesar dengan tombol tambah dan kurang')
  content.style.transformOrigin = '0 0'

  const home = () => {
    const box = viewport.getBoundingClientRect()
    return { left: box.left + viewport.clientLeft, top: box.top + viewport.clientTop, width: viewport.clientWidth, height: viewport.clientHeight }
  }
  function put(nx: number, ny: number, ns: number) {
    const old = scale
    scale = Math.max(1, Math.min(max, ns))
    const { width, height } = home()
    // The scaled content always covers the frame; when it is smaller than the frame it keeps its place.
    x = Math.max(Math.min(0, width - content.offsetWidth * scale), Math.min(0, nx))
    y = Math.max(Math.min(0, height - content.offsetHeight * scale), Math.min(0, ny))
    content.style.transform = scale === 1 && !x && !y ? own.transform : `translate(${x}px, ${y}px) scale(${scale})`
    viewport.style.touchAction = scale > 1 ? 'none' : 'pan-y'
    viewport.toggleAttribute('data-mw-zoomed', scale > 1)
    if (old !== scale)
      options.onChange?.(scale)
  }
  /** The point of the plan under (px, py) stays under it. */
  function around(px: number, py: number, next: number) {
    const to = Math.max(1, Math.min(max, next))
    put(px - (px - x) / scale * to, py - (py - y) / scale * to, to)
  }
  function glideTo(next: number, px = home().width / 2, py = home().height / 2) {
    gone?.stop()
    const from = { x, y, scale }
    const to = Math.max(1, Math.min(max, next))
    const end = { x: px - (px - x) / scale * to, y: py - (py - y) / scale * to }
    if (to === 1)
      end.x = end.y = 0
    gone = release(0, 1000, 0, t => put(from.x + (end.x - from.x) * t / 1000, from.y + (end.y - from.y) * t / 1000, from.scale + (to - from.scale) * t / 1000), 'settle')
  }
  const wheel = (event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey)
      return
    event.preventDefault()
    gone?.stop()
    const { left, top } = home()
    around(event.clientX - left, event.clientY - top, scale * Math.exp(-event.deltaY * (event.deltaMode ? 0.05 : 0.0025)))
  }
  const down = (event: PointerEvent) => {
    if (event.button > 0)
      return
    gone?.stop()
    travelled = fingers.size ? 99 : 0
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    viewport.setPointerCapture?.(event.pointerId)
  }
  const move = (event: PointerEvent) => {
    const was = fingers.get(event.pointerId)
    if (!was)
      return
    const now = { x: event.clientX, y: event.clientY }
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1]
    fingers.set(event.pointerId, now)
    travelled += Math.hypot(now.x - was.x, now.y - was.y)
    if (!other) {
      if (scale > 1)
        put(x + now.x - was.x, y + now.y - was.y, scale)
      return
    }
    const { left, top } = home()
    const before = Math.hypot(was.x - other.x, was.y - other.y) || 1
    put(x + (now.x - was.x) / 2, y + (now.y - was.y) / 2, scale)
    around((now.x + other.x) / 2 - left, (now.y + other.y) / 2 - top, scale * Math.hypot(now.x - other.x, now.y - other.y) / before)
  }
  const up = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId) || event.type === 'pointercancel' || travelled > 8)
      return
    const again = tap && event.timeStamp - tap.at < 320 && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 24
    tap = again ? undefined : { at: event.timeStamp, x: event.clientX, y: event.clientY }
    if (again) {
      const { left, top } = home()
      glideTo(scale > 1 ? 1 : 2, event.clientX - left, event.clientY - top)
    }
  }
  const key = (event: KeyboardEvent) => {
    if (event.target !== viewport || event.ctrlKey || event.metaKey)
      return
    const step = { ArrowLeft: [48, 0], ArrowRight: [-48, 0], ArrowUp: [0, 48], ArrowDown: [0, -48] }[event.key]
    if (step && scale > 1)
      put(x + step[0]!, y + step[1]!, scale)
    else if (event.key === '+' || event.key === '=')
      glideTo(scale * 1.5)
    else if (event.key === '-')
      glideTo(scale / 1.5)
    else if (event.key === '0')
      glideTo(1)
    else
      return
    event.preventDefault()
  }
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key } as const
  for (const [name, listen] of Object.entries(listeners))
    viewport.addEventListener(name, listen as EventListener)
  viewport.addEventListener('wheel', wheel, { passive: false })
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(() => put(x, y, scale)) : undefined
  sizes?.observe(viewport)
  put(0, 0, 1)
  return {
    reset: () => glideTo(1),
    zoomTo: next => glideTo(next),
    stop: keep(viewport, 'pan-zoom', () => {
      gone?.stop()
      sizes?.disconnect()
      for (const [name, listen] of Object.entries(listeners))
        viewport.removeEventListener(name, listen as EventListener)
      viewport.removeEventListener('wheel', wheel)
      viewport.removeAttribute('data-mw-zoomed')
      content.style.transform = own.transform
      content.style.transformOrigin = own.origin
      viewport.style.touchAction = own.touch
      for (const el of [viewport, content]) {
        if (!el.getAttribute('style'))
          el.removeAttribute('style')
      }
      marks.restore()
    }),
  }
}

type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
export interface SnapCornerOptions {
  corner?: Corner
  /** Distance from the edges, in px. */
  margin?: number
  storageKey?: string
  onChange?: (corner: Corner) => void
}
/**
 * A floating button that lives in a corner. Thrown or dropped, it flies to the corner it was heading for, at the speed
 * of the hand. At rest it is held by the corner itself, so a window that changes size takes it along. Less than 4 px of
 * movement is a press. With the keyboard, Alt and an arrow move it. Its area is its positioned parent, or the window.
 */
export function snapCorner(el: HTMLElement, options: SnapCornerOptions = {}): Stop {
  claim(el, 'snap-corner')
  const { margin = 16, storageKey } = options
  const own = el.getAttribute('style')
  const fixed = getComputedStyle(el).position === 'fixed'
  let corner: Corner = options.corner ?? 'bottom-right'
  try {
    const saved = storageKey && localStorage.getItem(storageKey)
    if (saved && /^(?:top|bottom)-(?:left|right)$/.test(saved))
      corner = saved as Corner
  }
  catch {
    // Private mode: the corner it was given.
  }
  let x = 0
  let y = 0
  let gone: { stop: Stop }[] = []
  let hand: { id: number, x: number, y: number, fromX: number, fromY: number, moved: boolean, trail: { t: number, x: number, y: number }[] } | undefined
  let swallow = false

  const put = () => (el.style.transform = x || y ? `translate(${x}px, ${y}px)` : '')
  function hold() {
    const [v, h] = corner.split('-')
    Object.assign(el.style, { top: v === 'top' ? `${margin}px` : 'auto', bottom: v === 'bottom' ? `${margin}px` : 'auto', left: h === 'left' ? `${margin}px` : 'auto', right: h === 'right' ? `${margin}px` : 'auto' })
    el.setAttribute('data-mw-corner', corner)
  }
  function area() {
    const parent = fixed ? null : el.offsetParent
    return parent ? parent.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  }
  function go(next: Corner, vx = 0, vy = 0) {
    const before = el.getBoundingClientRect()
    gone.forEach(run => run.stop())
    const changed = next !== corner
    corner = next
    x = y = 0
    put()
    hold()
    const now = el.getBoundingClientRect()
    x = before.left - now.left
    y = before.top - now.top
    put()
    gone = [
      release(x, 0, vx, (to) => {
        x = to
        put()
      }, 'settle'),
      release(y, 0, vy, (to) => {
        y = to
        put()
      }, 'settle'),
    ]
    if (!changed)
      return
    options.onChange?.(corner)
    try {
      if (storageKey)
        localStorage.setItem(storageKey, corner)
    }
    catch {
      // Not remembered, that is all.
    }
  }
  const down = (event: PointerEvent) => {
    if (event.button > 0 || hand)
      return
    gone.forEach(run => run.stop())
    // Caught at once: a quick throw has left a small button before its first move arrives.
    el.setPointerCapture?.(event.pointerId)
    hand = { id: event.pointerId, x: event.clientX, y: event.clientY, fromX: x, fromY: y, moved: false, trail: [] }
  }
  const move = (event: PointerEvent) => {
    if (hand?.id !== event.pointerId)
      return
    const dx = event.clientX - hand.x
    const dy = event.clientY - hand.y
    if (!hand.moved) {
      if (Math.hypot(dx, dy) < 4)
        return
      hand.moved = true
      el.setAttribute('data-mw-dragging', '')
    }
    hand.trail.push({ t: event.timeStamp, x: event.clientX, y: event.clientY })
    hand.trail = hand.trail.filter(p => event.timeStamp - p.t < 100)
    x = hand.fromX + dx
    y = hand.fromY + dy
    put()
  }
  const up = (event: PointerEvent) => {
    if (hand?.id !== event.pointerId)
      return
    const { moved, trail } = hand
    hand = undefined
    el.removeAttribute('data-mw-dragging')
    if (!moved)
      return
    swallow = true
    setTimeout(() => (swallow = false))
    const first = trail[0]
    const last = trail.at(-1)
    const time = first && last && last.t > first.t ? (last.t - first.t) / 1000 : 0
    const vx = time ? (last!.x - first!.x) / time : 0
    const vy = time ? (last!.y - first!.y) / time : 0
    const box = el.getBoundingClientRect()
    const room = area()
    // Where it would coast to decides, not where the hand let go.
    const px = box.left + box.width / 2 + vx * 0.18 - room.left
    const py = box.top + box.height / 2 + vy * 0.18 - room.top
    go(`${py < room.height / 2 ? 'top' : 'bottom'}-${px < room.width / 2 ? 'left' : 'right'}`, vx, vy)
  }
  const click = (event: Event) => {
    if (!swallow)
      return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  const key = (event: KeyboardEvent) => {
    if (!event.altKey)
      return
    const [v, h] = corner.split('-')
    const next = { ArrowUp: `top-${h}`, ArrowDown: `bottom-${h}`, ArrowLeft: `${v}-left`, ArrowRight: `${v}-right` }[event.key]
    if (!next)
      return
    event.preventDefault()
    go(next as Corner)
  }
  hold()
  el.style.touchAction = 'none'
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)
  el.addEventListener('click', click, true)
  el.addEventListener('keydown', key)
  return keep(el, 'snap-corner', () => {
    gone.forEach(run => run.stop())
    el.removeEventListener('pointerdown', down)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
    el.removeEventListener('pointercancel', up)
    el.removeEventListener('click', click, true)
    el.removeEventListener('keydown', key)
    el.removeAttribute('data-mw-corner')
    el.removeAttribute('data-mw-dragging')
    if (own === null)
      el.removeAttribute('style')
    else
      el.setAttribute('style', own)
  })
}
