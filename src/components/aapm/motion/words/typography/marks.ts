import type { Playing } from '../play'

import { isCalm, play, staggerDelay } from '../play'
import { onSeen } from '../seen'
import { claim, keep } from '../surfaces/shared'

type Stop = () => void

/** One band of light crosses the text of a `.mw-shine`, once, when it is first seen. The CSS draws it. */
export function shineOnce(el: HTMLElement): Stop {
  const off = () => el.removeAttribute('data-mw-on')
  const forget = onSeen(el, () => !isCalm() && el.setAttribute('data-mw-on', ''), 0.8)
  el.addEventListener('animationend', off)
  return () => {
    forget()
    el.removeEventListener('animationend', off)
    off()
  }
}

export type AnnotateKind = 'circle' | 'underline' | 'box' | 'strike'
export interface AnnotateOptions {
  /** A token (`--danger`) or any CSS colour. */
  tone?: string
  /** Another number gives another hand. The same number always gives the same stroke. */
  seed?: number
  /** Width of the stroke in px. */
  width?: number
}
type Point = [number, number]

/** A small repeatable source of numbers from -1 to 1. */
function hand(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1
  }
}
/** A soft curve through points. */
function curve(points: Point[]): string {
  let d = `M${points[0]!.map(n => n.toFixed(1)).join(' ')}`
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!
    const [x, y] = points[i]!
    const before = points[i - 2] ?? points[i - 1]!
    const after = points[i + 1] ?? points[i]!
    d += `C${[x0 + (x - before[0]) / 6, y0 + (y - before[1]) / 6, x - (after[0] - x0) / 6, y - (after[1] - y0) / 6, x, y].map(n => n.toFixed(1)).join(' ')}`
  }
  return d
}
interface Line { x: number, y: number, w: number, h: number }
function strokes(kind: AnnotateKind, lines: Line[], seed: number): string[] {
  const off = hand(seed)
  if (kind === 'underline' || kind === 'strike') {
    return lines.map(({ x, y, w, h }) => {
      const at = kind === 'strike' ? y + h * 0.54 : y + h - 1
      return curve([[x - 2, at + off()], [x + w * 0.3, at + off() * 1.5], [x + w * 0.7, at + off() * 1.5], [x + w + 3, at + off() * 1.5]])
    })
  }
  const x = Math.min(...lines.map(l => l.x)) - 6
  const y = Math.min(...lines.map(l => l.y)) - 3
  const w = Math.max(...lines.map(l => l.x + l.w)) + 6 - x
  const h = Math.max(...lines.map(l => l.y + l.h)) + 3 - y
  if (kind === 'box') {
    const at = (px: number, py: number): Point => [px + off() * 1.5, py + off() * 1.5]
    return [curve([at(x, y), at(x + w / 2, y), at(x + w, y)]), curve([at(x + w, y), at(x + w, y + h)]), curve([at(x + w, y + h), at(x + w / 2, y + h), at(x, y + h)]), curve([at(x, y + h), at(x, y - 1)])]
  }
  // A little more than one round, so the end passes the start as a pen does.
  return [curve(Array.from({ length: 15 }, (_, i): Point => {
    const angle = -2 + (i / 14) * Math.PI * 2.16
    const wide = 1 + i / 14 * 0.05 + off() * 0.012
    return [x + w / 2 + Math.cos(angle) * w / 2 * wide, y + h / 2 + Math.sin(angle) * h / 2 * wide]
  }))]
}

/**
 * A pen stroke around or under a few words, drawn once when they are seen. The irregular line comes from `seed`, not
 * from chance, so it is the same at every visit. Text that wraps is underlined line by line. A change of size draws
 * the stroke again at once, without the animation.
 */
export function annotate(el: HTMLElement, kind: AnnotateKind, options: AnnotateOptions = {}): Stop {
  claim(el, 'annotate')
  const tone = options.tone ?? '--primary'
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('data-mw-ink', kind)
  svg.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;fill:none;stroke-linecap:round;stroke-linejoin:round'
  svg.style.stroke = tone.startsWith('--') ? `var(${tone})` : tone
  svg.style.strokeWidth = String(options.width ?? 2)
  const placed = !/absolute|fixed|relative|sticky/.test(getComputedStyle(el).position)
  const styled = el.hasAttribute('style')
  if (placed)
    el.style.position = 'relative'
  let runs: Playing[] = []
  let size = ''
  let seen = false

  function draw() {
    const boxes = [...el.getClientRects()].filter(box => box.width > 1)
    const now = boxes.map(box => `${Math.round(box.width)}x${Math.round(box.height)}`).join()
    if (!seen || !boxes.length || now === size)
      return
    const first = !size
    size = now
    if (!svg.isConnected)
      el.append(svg)
    const zero = svg.getBoundingClientRect()
    runs.forEach(run => run.cancel())
    const paths = strokes(kind, boxes.map(box => ({ x: box.left - zero.left, y: box.top - zero.top, w: box.width, h: box.height })), options.seed ?? 7).map((d) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', d)
      path.setAttribute('pathLength', '1')
      return path
    })
    svg.replaceChildren(...paths)
    if (first)
      runs = paths.map((path, i) => play(path, { strokeDasharray: ['1 1', '1 1'], strokeDashoffset: ['1', '0'] }, { duration: 360 / Math.max(1, paths.length / 2), ease: 'through', delay: staggerDelay(i, paths.length), calm: 'in' }))
  }
  const forget = onSeen(el, () => {
    seen = true
    draw()
  }, 0.8)
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : undefined
  sizes?.observe(el.parentElement ?? el)
  return keep(el, 'annotate', () => {
    forget()
    sizes?.disconnect()
    runs.forEach(run => run.cancel())
    svg.remove()
    if (placed)
      el.style.position = ''
    if (!styled && !el.getAttribute('style'))
      el.removeAttribute('style')
  })
}

/* ---------- Search matches ---------- */

const NAME = 'mw-match'
const painted = new Map<Node, Range[]>()
const cleared = new WeakMap<Node, () => void>()
const canPaint = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight === 'function'
function paint() {
  const all = [...painted.values()].flat()
  if (all.length)
    CSS.highlights.set(NAME, new Highlight(...all))
  else
    CSS.highlights.delete(NAME)
}
/** Lower case without accents, with the place in the original of every letter. */
function fold(text: string): { text: string, at: number[] } {
  let out = ''
  const at: number[] = []
  for (let i = 0; i < text.length; i++) {
    for (const letter of text[i]!.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()) {
      out += letter
      at.push(i)
    }
  }
  at.push(text.length)
  return { text: out, at }
}

export interface MarkOptions {
  /** Text inside these is left alone. */
  skip?: string
  /** Most matches that are marked. */
  limit?: number
}
/**
 * Marks every place where `query` occurs in the text of `root`: literally, whatever the case or accents. Where the
 * browser can paint ranges the page itself is not touched; elsewhere each match is wrapped in `<mark>` until the next
 * call. A new call for the same `root` replaces the old marks. A match has to lie inside one text node.
 */
export function markMatches(root: Element, query: string, options: MarkOptions = {}): { count: number, clear: () => void } {
  cleared.get(root)?.()
  const { skip = 'script, style, textarea, [aria-hidden="true"]', limit = 1000 } = options
  const wanted = fold(query.trim()).text
  const ranges: Range[] = []
  if (wanted) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode() as Text | null; node && ranges.length < limit; node = walk.nextNode() as Text | null) {
      if (node.parentElement?.closest(skip))
        continue
      const { text, at } = fold(node.data)
      for (let i = text.indexOf(wanted); i >= 0 && ranges.length < limit; i = text.indexOf(wanted, i + wanted.length)) {
        const range = document.createRange()
        range.setStart(node, at[i]!)
        range.setEnd(node, at[i + wanted.length - 1]! + 1)
        ranges.push(range)
      }
    }
  }
  const marks: HTMLElement[] = []
  if (canPaint()) {
    painted.set(root, ranges)
    paint()
  }
  else {
    // From the last to the first: wrapping one splits its text node and would move the ones behind it.
    for (const { startContainer, startOffset, endOffset } of ranges.map(r => ({ startContainer: r.startContainer as Text, startOffset: r.startOffset, endOffset: r.endOffset })).reverse()) {
      const text = startContainer.splitText(startOffset)
      text.splitText(endOffset - startOffset)
      const mark = document.createElement('mark')
      mark.className = NAME
      text.replaceWith(mark)
      mark.append(text)
      marks.push(mark)
    }
  }
  const clear = () => {
    if (cleared.get(root) !== clear)
      return
    cleared.delete(root)
    if (painted.delete(root))
      paint()
    for (const mark of marks) {
      const parent = mark.parentNode
      mark.replaceWith(...mark.childNodes)
      parent?.normalize()
    }
  }
  cleared.set(root, clear)
  return { count: ranges.length, clear }
}
