import type { Playing } from '../play'

import { spoken } from '../aria'
import { DURATION, isCalm, play, staggerDelay } from '../play'

const running = new WeakMap<HTMLElement, () => void>()

/** Ends what an earlier call left running on `el`, and remembers how to end this one. */
function take(el: HTMLElement, end: () => void) {
  running.get(el)?.()
  running.set(el, end)
}
const over = (el: HTMLElement, end: () => void) => running.get(el) === end && running.delete(el)

const WHEEL = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
/**
 * A departure board: every letter that differs flips through two others to its new one, from left to right, the whole
 * change within 420 ms. A screen reader gets the new text at once. The element holds plain text again afterwards.
 */
export async function splitFlap(el: HTMLElement, text: string): Promise<void> {
  const old = running.has(el) ? el.dataset.mwFlap ?? '' : el.textContent ?? ''
  let runs: Playing[] = []
  let live = true
  const end = () => {
    live = false
    runs.forEach(run => run.cancel())
    runs = []
    el.removeAttribute('data-mw-flap')
    el.textContent = text
  }
  take(el, end)
  if (isCalm()) {
    end()
    over(el, end)
    await play(el, {}, { calm: 'in' }).finished
    return
  }
  const board = document.createElement('span')
  board.setAttribute('aria-hidden', 'true')
  const length = Math.max(old.length, text.length)
  const cells = Array.from({ length }, (_, i) => {
    const cell = document.createElement('span')
    cell.style.cssText = 'display:inline-block;white-space:pre'
    cell.textContent = old[i] ?? ' '
    return cell
  })
  board.append(...cells)
  el.dataset.mwFlap = text
  el.replaceChildren(spoken(text), board)
  const turning = cells.map((cell, i) => ({ cell, i })).filter(({ i }) => (old[i] ?? ' ') !== (text[i] ?? ' '))
  await Promise.all(turning.map(async ({ cell, i }, n) => {
    const wait = staggerDelay(n, turning.length)
    const faces = [WHEEL[(i * 7 + text.length) % WHEEL.length]!, text[i] ?? ' ']
    for (const [turn, face] of faces.entries()) {
      const out = play(cell, { transform: ['none', 'perspective(8em) rotateX(-90deg)'] }, { duration: 45, ease: 'linear', delay: turn ? 0 : wait, fill: 'forwards' })
      runs.push(out)
      await out.finished
      if (!live)
        return
      cell.textContent = face
      const back = play(cell, { transform: ['perspective(8em) rotateX(90deg)', 'none'] }, { duration: 45, ease: 'linear' })
      out.cancel()
      runs.push(back)
      await back.finished
      if (!live)
        return
    }
  }))
  if (live) {
    end()
    over(el, end)
  }
}

/** Longest common subsequence of two lists of words: for each new word the index of the old one it is, or -1. */
export function matchWords(old: string[], next: string[]): number[] {
  const table = Array.from({ length: old.length + 1 }, () => Array.from<number>({ length: next.length + 1 }).fill(0))
  for (let i = old.length - 1; i >= 0; i--) {
    for (let j = next.length - 1; j >= 0; j--)
      table[i]![j] = old[i] === next[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
  }
  const from = next.map(() => -1)
  for (let i = 0, j = 0; i < old.length && j < next.length;) {
    if (old[i] === next[j])
      from[j++] = i++
    else if (table[i + 1]![j]! >= table[i]![j + 1]!)
      i++
    else
      j++
  }
  return from
}

/**
 * Text that was edited shows what changed: words that left fade out struck, new ones fade in on a tint, and the ones
 * that stayed glide to their new place. Then the element holds plain text again. Beyond 80 words it only crossfades.
 */
export async function diffText(el: HTMLElement, next: string): Promise<void> {
  running.get(el)?.()
  const split = (text: string) => text.trim().split(/\s+/).filter(Boolean)
  const old = split(el.textContent ?? '')
  const words = split(next)
  const runs: Playing[] = []
  const styled = el.hasAttribute('style')
  const end = () => {
    runs.forEach(run => run.cancel())
    el.textContent = next
    el.style.position = ''
    if (!styled && !el.getAttribute('style'))
      el.removeAttribute('style')
  }
  if (isCalm() || Math.max(old.length, words.length) > 80) {
    el.textContent = next
    await play(el, { opacity: [0, 1] }, { duration: DURATION.base, calm: 'in' }).finished
    return
  }
  take(el, end)
  const wrap = (word: string) => {
    const span = document.createElement('span')
    span.style.display = 'inline-block'
    span.textContent = word
    return span
  }
  const lay = (spans: HTMLElement[]) => el.replaceChildren(...spans.flatMap((span, i) => i ? [' ', span] : [span]))
  const before = old.map(wrap)
  lay(before)
  const places = before.map(span => span.getBoundingClientRect())
  const from = matchWords(old, words)
  const after = words.map(wrap)
  lay(after)
  if (!/absolute|fixed|relative|sticky/.test(getComputedStyle(el).position))
    el.style.position = 'relative'
  const home = el.getBoundingClientRect()
  after.forEach((span, i) => {
    const was = places[from[i]!]
    if (!was) {
      runs.push(play(span, [{ opacity: 0, backgroundColor: 'color-mix(in oklab, var(--success-fill) 32%, transparent)' }, { opacity: 1, backgroundColor: 'color-mix(in oklab, var(--success-fill) 32%, transparent)', offset: 0.3 }, { opacity: 1 }], { duration: 900 }))
      return
    }
    const now = span.getBoundingClientRect()
    if (Math.abs(was.left - now.left) >= 0.5 || Math.abs(was.top - now.top) >= 0.5)
      runs.push(play(span, { transform: [`translate(${was.left - now.left}px, ${was.top - now.top}px)`, 'none'] }, { spring: 'settle' }))
  })
  before.forEach((span, i) => {
    if (from.includes(i))
      return
    const was = places[i]!
    span.setAttribute('aria-hidden', 'true')
    span.style.cssText = `position:absolute;left:${was.left - home.left}px;top:${was.top - home.top}px;text-decoration:line-through;color:var(--danger);pointer-events:none`
    el.append(span)
    runs.push(play(span, { opacity: [1, 0] }, { duration: DURATION.base, ease: 'linear', fill: 'forwards' }))
  })
  await Promise.all(runs.map(run => run.finished))
  if (running.get(el) === end) {
    running.delete(el)
    end()
  }
}
