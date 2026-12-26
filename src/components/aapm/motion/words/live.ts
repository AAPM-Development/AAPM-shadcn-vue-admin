/**
 * Words for data that changes while someone looks at it: a list that animates itself, the row that was just saved,
 * the thing that flew into its basket, the counter that rose. Each plays once and leaves nothing running.
 */
import type { Playing } from './play'

import { DURATION, EASE, isCalm, play } from './play'

export type Stop = () => void
interface Box { x: number, y: number, w: number, h: number }

/** A copy that only shows: no ids, no words of its own, nothing for a screen reader or a pointer. */
export function ghostOf(el: HTMLElement): HTMLElement {
  const ghost = el.cloneNode(true) as HTMLElement
  for (const part of [ghost, ...ghost.querySelectorAll<HTMLElement>('[id], [data-aapm-word]')]) {
    part.removeAttribute('id')
    part.removeAttribute('data-aapm-word')
  }
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  return ghost
}

/**
 * A list that animates itself. Whatever adds, removes or reorders its children (Vue, Livewire, HTMX, plain script):
 * a new one fades in, those that stay glide to their new place, one that left fades out where it stood. A change
 * during a glide continues from where things are. Lists longer than `limit` and hidden lists change at once.
 */
export function liveList(list: HTMLElement, { limit = 60 }: { limit?: number } = {}): Stop {
  const rest = new Map<HTMLElement, Box>()
  const runs = new Map<HTMLElement, Playing>()
  const ghosts = new Set<HTMLElement>()
  let positioned = false
  const kids = () => ([...list.children] as HTMLElement[]).filter(el => !ghosts.has(el))
  /** In the list's own scroll coordinates, so scrolling the page or the list moves nothing. */
  const boxOf = (el: Element): Box => {
    const r = el.getBoundingClientRect()
    const o = list.getBoundingClientRect()
    return { x: r.left - o.left + list.scrollLeft, y: r.top - o.top + list.scrollTop, w: r.width, h: r.height }
  }
  const keep = (el: HTMLElement, run: Playing) => {
    runs.set(el, run)
    void run.finished.then(() => runs.get(el) === run && runs.delete(el))
  }
  // A child that grows (longer text, an opened detail) moves its neighbours without any change to the list.
  const sizes = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
        for (const el of kids()) {
          if (!runs.has(el))
            rest.set(el, boxOf(el))
        }
      })
    : undefined
  const track = (el: HTMLElement) => {
    rest.set(el, boxOf(el))
    sizes?.observe(el)
  }

  function leave(el: HTMLElement, box: Box, next: Node | null) {
    // A table row taken out of the flow loses its columns.
    if (/^(?:TABLE|THEAD|TBODY|TFOOT|TR)$/.test(list.tagName))
      return
    if (!positioned && !/absolute|fixed|relative|sticky/.test(getComputedStyle(list).position)) {
      list.style.position = 'relative'
      positioned = true
    }
    const ghost = ghostOf(el)
    ghost.style.cssText += `;position:absolute;left:${box.x - list.clientLeft}px;top:${box.y - list.clientTop}px;width:${box.w}px;height:${box.h}px;margin:0;box-sizing:border-box;pointer-events:none`
    ghosts.add(ghost)
    // In its old place among its siblings, so `:nth-child` and `:last-child` look as they did until it is gone.
    list.insertBefore(ghost, next?.parentNode === list ? next : null)
    void play(ghost, { opacity: [1, 0], transform: ['none', 'scale(0.96)'] }, { duration: DURATION.exit, ease: 'exit', fill: 'forwards' }).finished.then(() => {
      ghosts.delete(ghost)
      ghost.remove()
    })
  }

  const changes = new MutationObserver((records) => {
    const now = kids()
    const present = new Set(now)
    const quiet = isCalm() || now.length > limit || !list.getClientRects().length
    for (const { removedNodes, nextSibling } of records) {
      for (const node of removedNodes) {
        const box = node instanceof HTMLElement && !present.has(node) && rest.get(node)
        if (!box)
          continue
        rest.delete(node)
        runs.get(node)?.cancel()
        runs.delete(node)
        sizes?.unobserve(node)
        if (!quiet)
          leave(node, box, nextSibling)
      }
    }
    // Where a child that is still gliding stands right now, as a distance from where it is going.
    const drift = new Map<HTMLElement, [number, number]>()
    for (const el of now) {
      const run = runs.get(el)
      if (!run)
        continue
      const seen = boxOf(el)
      run.cancel()
      runs.delete(el)
      const laid = boxOf(el)
      drift.set(el, [seen.x - laid.x, seen.y - laid.y])
    }
    for (const el of now) {
      const old = rest.get(el)
      const box = boxOf(el)
      rest.set(el, box)
      if (!old) {
        sizes?.observe(el)
        if (now.length <= limit)
          keep(el, play(el, { opacity: [0, 1], transform: ['scale(0.96)', 'none'] }, { calm: 'in' }))
        continue
      }
      const [x, y] = drift.get(el) ?? [0, 0]
      const dx = old.x + x - box.x
      const dy = old.y + y - box.y
      if (!quiet && (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5))
        keep(el, play(el, { transform: [`translate(${dx}px, ${dy}px)`, 'none'] }, { spring: 'settle' }))
    }
  })

  kids().forEach(track)
  sizes?.observe(list)
  changes.observe(list, { childList: true })
  return () => {
    changes.disconnect()
    sizes?.disconnect()
    runs.forEach(run => run.cancel())
    ghosts.forEach(ghost => ghost.remove())
    if (positioned)
      list.style.position = ''
  }
}

/**
 * A soft tint that fades from a row, a cell or a figure whose data has just changed: after a save, or when a live
 * update lands. `tone` is a token name or a CSS colour. It is a colour, not a movement, so calm mode keeps it, shorter.
 */
export function flash(el: HTMLElement, tone = '--primary'): Playing {
  if (typeof el.animate !== 'function')
    return { finished: Promise.resolve(), cancel() {}, finish() {} }
  const tint = tone.startsWith('--') ? `color-mix(in oklab, var(${tone}) 18%, transparent)` : tone
  const calm = isCalm()
  // The last frame is left open: the fade ends in whatever background the element really has.
  const run = el.animate(
    [{ backgroundColor: tint }, { backgroundColor: tint, offset: calm ? 0.8 : 0.3 }, {}],
    { duration: calm ? 800 : 1400, easing: calm ? 'linear' : EASE.out },
  )
  return { cancel: () => run.cancel(), finish: () => run.finish(), finished: run.finished.catch(() => {}) }
}

/**
 * Shows where a thing went: a copy of `el` flies on an arc into `target` and shrinks there, and the target answers
 * with one pop. For "added to the invoice", "moved to the folder". In calm mode only the target answers.
 */
export async function flyTo(el: HTMLElement, target: Element): Promise<void> {
  const from = el.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  if (isCalm() || !from.width || !to.width || typeof el.animate !== 'function') {
    await play(target, {}, { calm: 'in' }).finished
    return
  }
  const ghost = ghostOf(el)
  ghost.style.cssText += `;position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;margin:0;pointer-events:none;z-index:60`
  document.body.append(ghost)
  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  const way = Math.hypot(dx, dy)
  const small = Math.max(0.15, Math.min(1, Math.max(to.width / from.width, to.height / from.height)))
  // A thrown thing rises first: the bend of the arc is above the straight line, a third of the way at most.
  const lift = Math.min(96, way * 0.3)
  const frames = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8
    const x = 2 * (1 - t) * t * (dx / 2) + t * t * dx
    const y = 2 * (1 - t) * t * (dy / 2 - lift) + t * t * dy
    return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 + (small - 1) * t * t).toFixed(3)})`, opacity: t < 0.75 ? 1 : 1 - (t - 0.75) * 3 }
  })
  await play(ghost, frames, { duration: Math.min(520, 300 + way * 0.25), ease: 'through', fill: 'forwards' }).finished
  ghost.remove()
  await bump(target).finished
}

/** One pop of a counter or badge whose figure just rose. */
export function bump(el: Element): Playing {
  return play(el, { transform: ['scale(1.28)', 'none'] }, { spring: 'pop' })
}

/** One swing of a bell, hung from its top, when news arrives. Once: it is a notice, not an alarm. */
export function ring(el: Element): Playing {
  return play(el, [0, 15, -12, 8, -4, 0].map(turn => ({ transform: `rotate(${turn}deg)`, transformOrigin: '50% 10%' })), { duration: 640, ease: 'through' })
}

const fading = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()

/**
 * A figure that just moved says which way, for a moment: `data-mw-delta="up"` or `"down"` tints it and draws a small
 * arrow (CSS), and it gives a short nudge that way. Colour is never the only sign, so keep the direction in the text
 * or the label as well.
 */
export function delta(el: HTMLElement, change: number, hold = 1800): Stop {
  clearTimeout(fading.get(el))
  const clear = () => {
    clearTimeout(fading.get(el))
    fading.delete(el)
    delete el.dataset.mwDelta
  }
  if (!change) {
    clear()
    return clear
  }
  el.dataset.mwDelta = change > 0 ? 'up' : 'down'
  play(el, { transform: [`translateY(${change > 0 ? 5 : -5}px)`, 'none'] }, { spring: 'snap' })
  fading.set(el, setTimeout(clear, hold))
  return clear
}
