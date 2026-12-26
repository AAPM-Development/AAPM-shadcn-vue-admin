/**
 * Read more: a long text shows its first lines with a fade at the foot, and opens to its full height on request. The
 * text is uncovered by a cut and what follows rides down with the edge; no height is animated.
 */
import type { Playing } from '../play'

import { DURATION, isCalm, play } from '../play'
import { claim, keep, neighbours, placesOf } from './shared'

type Stop = () => void

export interface ReadMoreOptions {
  /** Lines shown while closed. */
  lines?: number
  /** Text of the button while closed. */
  more?: string
  /** Text of the button while open. */
  less?: string
}

let made = 0
const SELECTOR = '.mw-read-more, [data-aapm-word~="read-more"]'
const cut = (px: number) => `inset(0px 0px ${px}px 0px)`

/**
 * `region` holds the text, `button` opens and closes it (`aria-expanded`, `aria-controls`; its text, or that of a
 * `[data-mw-label]` inside it, switches). While the whole text fits in `lines`, there is no fade and the button is
 * gone (`data-mw-unneeded`); a resize that changes this brings it back. Calm mode: the text changes at once and fades
 * in.
 */
export function readMore(region: HTMLElement, button: HTMLElement, options: ReadMoreOptions = {}): Stop {
  const { lines = 3, more = 'Selengkapnya', less = 'Ringkas' } = options
  claim(region, 'read-more')
  const label = () => button.querySelector<HTMLElement>('[data-mw-label]') ?? button
  const before = {
    text: label().textContent,
    expanded: button.getAttribute('aria-expanded'),
    controls: button.getAttribute('aria-controls'),
    id: region.id,
    lines: region.style.getPropertyValue('--mw-lines'),
    classed: region.matches(SELECTOR),
    open: region.hasAttribute('data-mw-open'),
  }
  if (!before.classed)
    region.classList.add('mw-read-more')
  if (!region.id)
    region.id = `mw-read-more-${++made}`
  region.style.setProperty('--mw-lines', String(lines))
  button.setAttribute('aria-controls', region.id)

  let open = region.hasAttribute('data-mw-open')
  /** The height of the closed text in px, known once it has been seen closed and too long. */
  let limit = 0
  let runs: Playing[] = []
  let turn = 0
  const say = () => {
    button.setAttribute('aria-expanded', String(open))
    label().textContent = open ? less : more
  }
  const need = (needed: boolean) => {
    region.toggleAttribute('data-mw-fits', !needed)
    button.toggleAttribute('data-mw-unneeded', !needed)
  }
  function check() {
    if (runs.length)
      return
    if (!open) {
      const over = region.scrollHeight - region.clientHeight > 1
      if (over)
        limit = region.clientHeight
      need(over)
    }
    else if (limit && region.scrollHeight <= limit + 1) {
      // Made wider while open, the text now fits in its lines: there is nothing left to close.
      open = false
      region.removeAttribute('data-mw-open')
      say()
      need(false)
    }
  }

  function toggle() {
    const next = !open
    const mine = ++turn
    const around = neighbours(region)
    const seen = placesOf(around)
    runs.forEach(run => run.cancel())
    runs = []
    // Both layouts are measured, then everything moves inside the open one: the cut hides what is not yet shown.
    region.removeAttribute('data-mw-open')
    const shut = region.getBoundingClientRect().height
    const laidShut = placesOf(around)
    region.setAttribute('data-mw-open', '')
    const diff = region.getBoundingClientRect().height - shut
    const laid = placesOf(around)
    const lead = around.find(el => Math.abs(laid.get(el)!.top - laidShut.get(el)!.top) >= 0.5)
    // How much of the text is covered on screen right now: all of the extra, none of it, or a part in mid-move.
    const covered = lead ? Math.min(diff, Math.max(0, laid.get(lead)!.top - seen.get(lead)!.top)) : open ? 0 : diff
    open = next
    say()
    if (isCalm() || diff < 1) {
      region.toggleAttribute('data-mw-open', next)
      runs = [play(region, {}, { calm: 'in' })]
      void runs[0]!.finished.then(() => mine === turn && (runs = []))
      return
    }
    const shift = (el: HTMLElement, to: DOMRect) => `translate(${to.left - laid.get(el)!.left}px, ${to.top - laid.get(el)!.top}px)`
    const moved = around.filter(el => shift(el, seen.get(el)!) !== shift(el, next ? laid.get(el)! : laidShut.get(el)!))
    if (next) {
      runs = [
        play(region, { clipPath: [cut(covered), cut(0)] }, { spring: 'settle' }),
        ...moved.map(el => play(el, { transform: [shift(el, seen.get(el)!), 'none'] }, { spring: 'settle' })),
      ]
      void Promise.all(runs.map(run => run.finished)).then(() => mine === turn && (runs = []))
      return
    }
    const timing = { duration: DURATION.enter, ease: 'exit', fill: 'forwards' } as const
    runs = [
      play(region, { clipPath: [cut(covered), cut(diff)] }, timing),
      ...moved.map(el => play(el, { transform: [shift(el, seen.get(el)!), shift(el, laidShut.get(el)!)] }, timing)),
    ]
    const closing = runs
    void Promise.all(closing.map(run => run.finished)).then(() => {
      if (mine !== turn)
        return
      region.removeAttribute('data-mw-open')
      closing.forEach(run => run.cancel())
      runs = []
    })
  }

  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(check) : undefined
  say()
  check()
  sizes?.observe(region)
  button.addEventListener('click', toggle)
  return keep(region, 'read-more', () => {
    button.removeEventListener('click', toggle)
    sizes?.disconnect()
    turn++
    runs.forEach(run => run.cancel())
    runs = []
    label().textContent = before.text
    for (const [name, value] of [['aria-expanded', before.expanded], ['aria-controls', before.controls]] as const) {
      if (value === null)
        button.removeAttribute(name)
      else
        button.setAttribute(name, value)
    }
    button.removeAttribute('data-mw-unneeded')
    region.removeAttribute('data-mw-fits')
    region.toggleAttribute('data-mw-open', before.open)
    if (!before.classed)
      region.classList.remove('mw-read-more')
    if (!before.id)
      region.removeAttribute('id')
    if (before.lines)
      region.style.setProperty('--mw-lines', before.lines)
    else
      region.style.removeProperty('--mw-lines')
  })
}
