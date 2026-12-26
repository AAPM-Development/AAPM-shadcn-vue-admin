/**
 * Words made of text. Splitting, scrambling and drawing run on anime.js, loaded the first time a page
 * needs one of them; the text itself stays in the page for screen readers, search and copy.
 */
import { loadAnime } from './anime'
import { spoken as hiddenText } from './aria'
import { DURATION, EASE, isCalm, play, staggerDelay } from './play'

export interface RevealOptions { by?: 'lines' | 'words' | 'chars', delay?: number }

/** Lines rise from behind their own baseline, or words settle from a light blur. Returns a revert. */
export async function revealText(el: HTMLElement, { by = 'lines', delay = 0 }: RevealOptions = {}): Promise<() => void> {
  if (isCalm()) {
    play(el, {}, { calm: 'in' })
    return () => {}
  }
  el.style.visibility = 'hidden' // no flash of the finished text while the splitter loads
  const { splitText } = await loadAnime().catch((error) => {
    el.style.visibility = ''
    throw error
  })
  const split = splitText(el, { [by]: by === 'lines' ? { wrap: 'clip' } : true, accessible: true })
  await document.fonts?.ready // the splitter finds the line breaks once the final typeface is there, not before
  el.style.visibility = ''
  const parts = split[by] as HTMLElement[]
  const runs = parts.map((part, i) => play(
    part,
    by === 'lines'
      ? { transform: ['translateY(105%)', 'none'] }
      : { opacity: [0, 1], transform: [`translateY(${by === 'words' ? 0.4 : 0.25}em)`, 'none'], filter: ['blur(4px)', 'blur(0px)'] },
    { duration: DURATION.reveal, ease: 'emphasis', delay: delay + (by === 'lines' ? i * 80 : staggerDelay(i, parts.length) * 2) },
  ))
  let over = false
  const revert = () => {
    if (over) // the page may have changed the text since: never put the old one back
      return
    over = true
    runs.forEach(r => r.cancel())
    split.revert()
  }
  // Back to plain text as soon as it is still: selection, wrapping and translation work again.
  void Promise.all(runs.map(r => r.finished)).then(revert)
  return revert
}

/** Random signs lock into the final code, left to right. For codes and serials, never for sentences. */
export async function scramble(el: HTMLElement, text: string): Promise<void> {
  if (isCalm()) {
    el.textContent = text
    return
  }
  const { animate, scrambleText } = await loadAnime()
  const shown = document.createElement('span')
  shown.setAttribute('aria-hidden', 'true')
  shown.textContent = el.textContent
  // Not a class: a page without Tailwind would show the code twice.
  el.replaceChildren(shown, hiddenText(text))
  await animate(shown, { innerHTML: scrambleText({ text, chars: '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ', duration: 640 }) })
  if (el.contains(shown))
    el.textContent = text
}

function letters(text: string) {
  return typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? Array.from(new Intl.Segmenter('id', { granularity: 'grapheme' }).segment(text), s => s.segment)
    : Array.from(text)
}

/** Longest common subsequence: the letters both texts share, in order. */
export function sharedLetters(a: string[], b: string[]): [number, number][] {
  const table = Array.from({ length: a.length + 1 }, () => b.map(() => 0).concat(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--)
      table[i]![j] = a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
  }
  const pairs: [number, number][] = []
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j])
      pairs.push([i++, j++])
    else if (table[i + 1]![j]! >= table[i]![j + 1]!)
      i++
    else
      j++
  }
  return pairs
}

/**
 * Text morph: "Simpan" → "Menyimpan" → "Tersimpan". Letters both words share glide to their new place, the
 * rest cross-fades, and the box follows the new width. The element holds one plain text node at rest.
 */
export async function morphText(el: HTMLElement, next: string): Promise<void> {
  const prev = el.dataset.aapmText ?? el.textContent ?? ''
  if (prev === next)
    return
  el.dataset.aapmText = next
  if (isCalm() || !el.isConnected) {
    el.textContent = next
    play(el, {}, { calm: 'in' })
    return
  }
  const wrap = (text: string) => letters(text).map((ch) => {
    const s = document.createElement('span')
    s.textContent = ch
    s.style.cssText = 'display:inline-block;white-space:pre'
    return s
  })
  const old = wrap(prev)
  el.replaceChildren(...old)
  const base = el.getBoundingClientRect()
  const from = old.map(s => s.getBoundingClientRect())
  const fresh = wrap(next)
  el.replaceChildren(...fresh)
  const box = el.getBoundingClientRect()
  const to = fresh.map(s => s.getBoundingClientRect())
  const pairs = sharedLetters(old.map(s => s.textContent!), fresh.map(s => s.textContent!))
  const kept = new Map(pairs.map(([i, j]) => [j, i]))
  const stays = new Set(pairs.map(([i]) => i))
  // Leaving letters lie over the text in their old place; they take no room.
  const ghosts = old.flatMap((s, i) => {
    if (stays.has(i))
      return []
    s.style.cssText += `;position:absolute;left:${from[i]!.left - base.left}px;top:${from[i]!.top - base.top}px;pointer-events:none`
    s.setAttribute('aria-hidden', 'true')
    return [s]
  })
  const { position } = getComputedStyle(el)
  if (position === 'static')
    el.style.position = 'relative'
  el.append(...ghosts)
  const runs = [
    ...ghosts.map(s => play(s, { opacity: [1, 0], filter: ['blur(0px)', 'blur(3px)'] }, { duration: DURATION.exit, ease: 'exit', fill: 'forwards' })),
    ...fresh.map((s, j) => {
      const i = kept.get(j)
      return i === undefined
        ? play(s, { opacity: [0, 1], filter: ['blur(3px)', 'blur(0px)'] }, { duration: DURATION.base, delay: 60 })
        : play(s, { transform: [`translateX(${from[i]!.left - base.left - (to[j]!.left - box.left)}px)`, 'none'] }, { spring: 'settle' })
    }),
    play(el, { width: [`${base.width}px`, `${box.width}px`] }, { duration: DURATION.travel, ease: EASE.emphasis }),
  ]
  await Promise.all(runs.map(r => r.finished))
  if (el.dataset.aapmText === next) {
    el.textContent = next
    if (position === 'static')
      el.style.position = ''
    delete el.dataset.aapmText
  }
}

/**
 * Text that arrives in pieces (an AI answer, a log). Shows real pieces as they come at an even pace; it
 * never delays text that is already there. `push` adds, `end` resolves when everything is on screen.
 */
export function streamText(el: HTMLElement, { perSecond = 90 }: { perSecond?: number } = {}) {
  let queue: string[] = []
  let frame = 0
  let last = 0
  let owed = 0
  let done: (() => void) | undefined
  el.dataset.aapmStreaming = ''
  const finish = () => {
    delete el.dataset.aapmStreaming
    done?.()
  }
  const tick = (now: number) => {
    owed += ((now - (last || now)) / 1000) * perSecond * Math.max(1, queue.length / 60) // a long backlog speeds up
    last = now
    const n = Math.floor(owed)
    owed -= n
    if (n)
      el.append(queue.splice(0, n).join(''))
    frame = queue.length ? requestAnimationFrame(tick) : 0
    if (!frame && done)
      finish()
  }
  return {
    push(text: string) {
      if (isCalm()) {
        el.append(text)
        return
      }
      queue.push(...letters(text))
      if (!frame) {
        last = 0
        frame = requestAnimationFrame(tick)
      }
    },
    end: () => new Promise<void>((resolve) => {
      done = resolve
      if (!frame)
        finish()
    }),
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
      queue = []
      finish()
    },
  }
}
