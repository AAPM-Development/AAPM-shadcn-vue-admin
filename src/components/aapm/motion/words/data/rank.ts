/** Series against each other: a legend that hides and shows them, bars that overtake one another, a pin on a map. */
import type { Playing } from '../play'

import { spoken } from '../aria'
import { DURATION, EASE, isCalm, play, staggerDelay } from '../play'
import { arrange, countTo, formatNumber, matrixOf, parseNumber, rendered, stopCount } from './util'

type Stop = () => void

/* ---------- legend-toggle ---------- */

export interface LegendOptions {
  /** Ids of the series on screen after every change. */
  onChange?: (visible: string[]) => void
  /** What a screen reader hears when the last series is asked to leave. */
  refused?: string
}

/**
 * A legend whose entries are switches. Inside `root` (`class="mw-legend"`), a `<button data-mw-for="id">` hides and
 * shows every `[data-mw-series="id"]`: a hidden series sinks to the baseline and fades, and its button reads as
 * `aria-pressed="false"`. The last series on screen stays: its button shakes its head instead.
 */
export function legend(root: HTMLElement, options: LegendOptions = {}): Stop {
  const status = spoken('', true)
  root.after(status)
  const buttons = () => [...root.querySelectorAll<HTMLElement>('[data-mw-for]')]
  const seriesOf = (id: string | undefined) => [...root.querySelectorAll<HTMLElement>('[data-mw-series]')].filter(el => el.dataset.mwSeries === id)
  const shown = (button: Element) => button.getAttribute('aria-pressed') !== 'false'
  const found = new Map<Element, string | null>()
  const hid = new WeakSet<Element>()
  const runs = new Map<Element, Playing>()

  function apply(button: HTMLElement, on: boolean, animate: boolean) {
    button.setAttribute('aria-pressed', String(on))
    for (const el of seriesOf(button.dataset.mwFor)) {
      // Turned round half way: it goes on from the height and the strength it has now.
      let from: Keyframe = on ? { opacity: 0, transform: 'scaleY(0)' } : { opacity: 1, transform: 'none' }
      const running = runs.get(el)
      if (running) {
        const style = getComputedStyle(el)
        if (style.transform && Number.isFinite(Number(style.opacity)))
          from = { opacity: Number(style.opacity), transform: style.transform }
        running.cancel()
        runs.delete(el)
      }
      el.toggleAttribute('data-mw-off', !on)
      if (!on && !el.hasAttribute('aria-hidden')) {
        el.setAttribute('aria-hidden', 'true')
        hid.add(el)
      }
      else if (on && hid.has(el)) {
        el.removeAttribute('aria-hidden')
        hid.delete(el)
      }
      if (!animate)
        continue
      const run = on
        ? play(el, [from, { opacity: 1, transform: 'none' }], { duration: DURATION.base, calm: 'in' })
        : play(el, [from, { opacity: 0, transform: 'scaleY(0)' }], { duration: DURATION.exit, ease: 'exit', calm: 'out' })
      runs.set(el, run)
      void run.finished.then(() => runs.get(el) === run && runs.delete(el))
    }
  }

  const click = (event: Event) => {
    const button = (event.target as Element).closest?.<HTMLElement>('[data-mw-for]')
    if (!button || !root.contains(button))
      return
    const on = shown(button)
    if (on && buttons().filter(shown).length <= 1) {
      play(button, { transform: [0, -4, 4, -3, 2, 0].map(x => `translateX(${x}px)`) }, { duration: 300, ease: 'linear', calm: 'in' })
      status.textContent = ''
      status.textContent = options.refused ?? 'Minimal satu seri tetap tampil.'
      return
    }
    apply(button, !on, true)
    options.onChange?.(buttons().filter(shown).map(b => b.dataset.mwFor!))
  }

  for (const button of buttons()) {
    found.set(button, button.getAttribute('aria-pressed'))
    apply(button, shown(button), false)
  }
  root.addEventListener('click', click)
  return () => {
    root.removeEventListener('click', click)
    for (const run of runs.values())
      run.cancel()
    runs.clear()
    status.remove()
    for (const [button, pressed] of found) {
      if (pressed === null)
        button.removeAttribute('aria-pressed')
      else
        button.setAttribute('aria-pressed', pressed)
    }
    for (const el of root.querySelectorAll('[data-mw-series]')) {
      el.removeAttribute('data-mw-off')
      if (hid.has(el))
        el.removeAttribute('aria-hidden')
    }
  }
}

/* ---------- bar-race ---------- */

export interface RaceOptions {
  /** The value of a full bar. Default: the highest value of each update. */
  max?: number
  format?: (value: number) => string
  /** The page owns the order (it may return a promise): the word then only animates what it rendered. */
  onOrder?: (ids: string[]) => unknown
}

/**
 * Bars that re-rank. Each child of `list` (`class="mw-race"`) with `data-mw-id` is one row; inside it `[data-mw-bar]`
 * is the bar, `[data-mw-figure]` the figure and `[data-mw-rank]` the place. `update({ id: value })` stretches each bar
 * to its value from where it is, rolls the figures, and lets the rows glide to their new places. Equal values keep
 * the order they had.
 */
export function barRace(list: HTMLElement, options: RaceOptions = {}): { update: (values: Record<string, number>) => void, stop: () => void } {
  const format = options.format ?? formatNumber
  const rows = () => ([...list.children] as HTMLElement[]).filter(row => row.dataset.mwId !== undefined)
  const known = new Map<string, number>()
  const runs = new Map<Element, Playing>()
  let turn = 0
  const keep = (el: Element, run: Playing) => {
    runs.set(el, run)
    void run.finished.then(() => runs.get(el) === run && runs.delete(el))
  }
  const drop = (el: Element) => {
    runs.get(el)?.cancel()
    runs.delete(el)
  }

  async function update(values: Record<string, number>) {
    const mine = ++turn
    const all = rows()
    const top = options.max ?? (Math.max(0, ...Object.values(values)) || 1)
    // Seen with the glides of the last update still running: this one starts from what is on screen.
    const seen = new Map(all.map(row => [row, row.getBoundingClientRect()]))
    for (const row of all) {
      const id = row.dataset.mwId!
      const value = values[id]
      if (value === undefined)
        continue
      const bar = row.querySelector<HTMLElement>('[data-mw-bar]')
      if (bar) {
        const to = +Math.max(0, Math.min(1, value / top)).toFixed(4)
        const from = runs.has(bar) ? matrixOf(bar).a : Number(bar.style.getPropertyValue('--mw-value')) || 0
        drop(bar)
        bar.style.setProperty('--mw-value', String(to))
        if (Math.abs(from - to) > 0.001)
          keep(bar, play(bar, { transform: [`scaleX(${from})`, `scaleX(${to})`] }, { duration: DURATION.travel, ease: 'emphasis' }))
      }
      const figure = row.querySelector('[data-mw-figure]')
      if (figure)
        countTo(figure, known.get(id) ?? parseNumber(figure.textContent ?? ''), value, DURATION.travel, format)
      known.set(id, value)
    }
    const order = all
      .map((row, i) => ({ row, i, value: known.get(row.dataset.mwId!) ?? Number.NEGATIVE_INFINITY }))
      .sort((a, b) => b.value - a.value || a.i - b.i)
      .map(entry => entry.row)
    if (order.some((row, i) => row !== all[i])) {
      if (options.onOrder) {
        await rendered(list, options.onOrder(order.map(row => row.dataset.mwId!)))
        if (mine !== turn)
          return
      }
      else {
        arrange(list, order)
      }
    }
    rows().forEach((row, i) => {
      const rank = row.querySelector('[data-mw-rank]')
      if (rank && rank.textContent !== String(i + 1))
        rank.textContent = String(i + 1)
      drop(row)
      const old = seen.get(row)
      if (!old)
        return
      const now = row.getBoundingClientRect()
      const dx = old.left - now.left
      const dy = old.top - now.top
      if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5)
        keep(row, play(row, { transform: [`translate(${dx}px, ${dy}px)`, 'none'] }, { spring: 'settle', calm: 'in' }))
    })
  }

  return {
    update: values => void update(values),
    stop() {
      turn++
      for (const run of runs.values())
        run.cancel()
      runs.clear()
      for (const figure of list.querySelectorAll('[data-mw-figure]'))
        stopCount(figure)
    },
  }
}

/* ---------- pin-drop ---------- */

const dropping = new WeakMap<HTMLElement, Playing>()

/**
 * A pin lands on the map. `el` (`class="mw-pin"`) marks the spot on the ground and holds the pin as its one child: the
 * child falls and squashes once, the shadow gathers and one ring spreads (CSS, while `data-mw-drop` is set). For
 * several pins pass each one's `index` and the `count`: they land one after another, the last within 240 ms of the
 * first. Calm mode fades the pin in.
 */
export function dropPin(el: HTMLElement, index = 0, count = index + 1): Playing {
  dropping.get(el)?.cancel()
  const body = el.firstElementChild
  if (isCalm() || !body || typeof body.animate !== 'function')
    return play(el, {}, { calm: 'in' })
  const delay = staggerDelay(index, count)
  el.style.setProperty('--mw-delay', `${delay}ms`)
  el.removeAttribute('data-mw-drop')
  void el.offsetWidth // the shadow and the ring start again from the top
  el.setAttribute('data-mw-drop', '')
  const run = play(body, [
    { transform: 'translateY(-40px)', opacity: 0, easing: EASE.exit },
    { opacity: 1, offset: 0.15 },
    { transform: 'translateY(0) scale(1, 1)', offset: 0.5, easing: EASE.out },
    { transform: 'translateY(0) scale(1.14, 0.82)', offset: 0.68, easing: EASE.out },
    { transform: 'translateY(0) scale(1, 1)' },
  ], { duration: 420, ease: 'linear', delay })
  let over = false
  const clean = () => {
    if (over)
      return
    over = true
    dropping.delete(el)
    el.removeAttribute('data-mw-drop')
    el.style.removeProperty('--mw-delay')
    if (!el.getAttribute('style'))
      el.removeAttribute('style')
  }
  const playing: Playing = {
    finished: run.finished.then(clean),
    cancel() {
      run.cancel()
      clean()
    },
    finish() {
      run.finish()
      clean()
    },
  }
  dropping.set(el, playing)
  return playing
}
