/** Small parts the words of the `data` set share: numbers the Indonesian way, a count that rolls, a safe reorder. */
import type { Playing } from '../play'

import { isCalm } from '../play'

export const SVG = 'http://www.w3.org/2000/svg'
export const DONE: Playing = { finished: Promise.resolve(), cancel() {}, finish() {} }

const NUMBER = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })
/** `27450` → `27.450`, `83.3` → `83,3`. */
export const formatNumber = (value: number) => NUMBER.format(value)

/** `Rp 1.250.000` → 1250000, `83,3%` → 83.3, `-2,5` → -2.5. Anything without a digit is NaN. */
export function parseNumber(text: string): number {
  const clean = text.replace(/[^\d,.\-\u2212]/g, '').replace(/\u2212/g, '-').replace(/\./g, '').replace(',', '.')
  return /\d/.test(clean) ? Number.parseFloat(clean) : Number.NaN
}

export function svgEl<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, name)
  for (const [key, value] of Object.entries(attrs))
    el.setAttribute(key, String(value))
  return el
}

let serial = 0
/** An id nobody else on the page has. */
export const freshId = (prefix: string) => `${prefix}-${(++serial).toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** A cubic-bezier easing as a function, from the same string the animations use. */
export function easing(curve: string): (t: number) => number {
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = (curve.match(/-?[\d.]+/g) ?? []).map(Number)
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  return (t) => {
    if (t <= 0 || t >= 1)
      return Math.min(1, Math.max(0, t))
    let lo = 0
    let hi = 1
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (at(x1, x2, mid) < t)
        lo = mid
      else
        hi = mid
    }
    return at(y1, y2, (lo + hi) / 2)
  }
}

const counting = new WeakMap<Element, number>()
/**
 * Rolls the figure in `el` from one number to another. It is a measure, not a movement, but it still changes at once
 * in calm mode and wherever there is no frame clock. A second call takes over from the first.
 */
export function countTo(el: Element, from: number, to: number, ms: number, format: (value: number) => string = formatNumber) {
  cancelAnimationFrame(counting.get(el) ?? 0)
  counting.delete(el)
  if (isCalm() || from === to || !Number.isFinite(from) || typeof requestAnimationFrame !== 'function') {
    el.textContent = format(to)
    return
  }
  // Whole numbers stay whole on the way, a figure with decimals keeps one.
  const round = Number.isInteger(from) && Number.isInteger(to) ? Math.round : (n: number) => Math.round(n * 10) / 10
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms)
    el.textContent = format(t < 1 ? round(from + (to - from) * (1 - (1 - t) ** 3)) : to)
    if (t < 1 && el.isConnected)
      counting.set(el, requestAnimationFrame(step))
    else
      counting.delete(el)
  }
  counting.set(el, requestAnimationFrame(step))
}
/** Stops a count where it is (the element is going away). */
export function stopCount(el: Element) {
  cancelAnimationFrame(counting.get(el) ?? 0)
  counting.delete(el)
}

/** Puts `nodes` in this order inside `parent` without dropping the focus that sits in one of them. */
export function arrange(parent: Element, nodes: Element[]) {
  const active = document.activeElement
  const held = active instanceof HTMLElement && nodes.some(node => node.contains(active)) ? active : undefined
  let moved = false
  let next: Element | null = null
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]!
    if (node.nextElementSibling !== next || node.parentNode !== parent) {
      parent.insertBefore(node, next)
      moved = true
    }
    next = node
  }
  if (moved && held && document.activeElement !== held)
    held.focus({ preventScroll: true })
  return moved
}

const frame = () => new Promise<void>(resolve => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => resolve()) : setTimeout(resolve)))
/**
 * Waits until whoever owns `list` has put it in its new order: a framework renders a moment later, a server after its
 * answer. Resolves on the first change of the children, or two frames after `answer` settles if nothing changes.
 */
export function rendered(list: Element, answer: unknown): Promise<void> {
  return new Promise<void>((resolve) => {
    const watch = new MutationObserver(done)
    function done() {
      watch.disconnect()
      resolve()
    }
    watch.observe(list, { childList: true })
    void Promise.resolve(answer).then(frame, frame).then(frame).then(done)
  })
}

/** The x scale (`a`), y scale (`d`) and shifts of the transform an element shows right now. */
export function matrixOf(el: Element): { a: number, b: number, d: number, e: number, f: number } {
  const text = getComputedStyle(el).transform
  const m = text?.match(/matrix\(([^)]+)\)/)?.[1]?.split(',').map(Number)
  return m?.length === 6 ? { a: m[0]!, b: m[1]!, d: m[3]!, e: m[4]!, f: m[5]! } : { a: 1, b: 0, d: 1, e: 0, f: 0 }
}
