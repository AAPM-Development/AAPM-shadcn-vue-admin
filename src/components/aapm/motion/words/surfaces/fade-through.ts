/**
 * Fade through: for two views that have nothing in common (a list and its empty state, a chart and a form). The old
 * one fades away first, then the new one arrives, slightly growing. Nothing slides, because nothing connects them.
 */
import type { Playing } from '../play'

import { isCalm, play } from '../play'
import { glide, neighbours, placesOf } from './shared'

interface Turn {
  phase: 'out' | 'update' | 'in'
  /** Changes still to make before anything fades in, in the order they were asked for. */
  updates: (() => unknown)[]
  runs: Playing[]
  done: Promise<void>
}

const turns = new WeakMap<HTMLElement, Turn>()
const OUT = 90
const IN = 210
const views = (container: HTMLElement) => [...container.children] as HTMLElement[]

/**
 * Fades what `container` shows out (90 ms), runs `update`, and fades what it shows then in from 96% (210 ms). What
 * follows the container glides to its new place when the height changes. A call while the old view is still fading
 * joins that fade; a call while the new one arrives fades it out again from where it is. Either way every `update`
 * runs, in order, and the last view is the one that stays. Calm mode: `update`, then one short fade in.
 */
export function fadeThrough(container: HTMLElement, update: () => unknown): Promise<void> {
  const current = turns.get(container)
  if (current && current.phase !== 'in') {
    current.updates.push(update)
    return current.done
  }
  // The view that was arriving leaves from the opacity it has reached.
  const seen = new Map(current ? views(container).map(el => [el, getComputedStyle(el).opacity || '1']) : [])
  const around = placesOf(neighbours(container))
  current?.runs.forEach(run => run.cancel())

  const turn: Turn = { phase: 'out', updates: [update], runs: [], done: Promise.resolve() }
  turns.set(container, turn)
  turn.done = (async () => {
    const leaving = isCalm()
      ? []
      : views(container).map(el => play(el, { opacity: [seen.get(el) ?? '1', '0'] }, { duration: OUT, ease: 'exit', fill: 'forwards' }))
    turn.runs = leaving
    await Promise.all(leaving.map(run => run.finished))
    turn.phase = 'update'
    try {
      while (turn.updates.length)
        await turn.updates.shift()!()
    }
    catch (error) {
      // A change that failed must not leave the old view invisible, or later calls waiting behind it.
      leaving.forEach(run => run.cancel())
      turns.delete(container)
      throw error
    }
    if (!container.isConnected) {
      leaving.forEach(run => run.cancel())
      turns.delete(container)
      return
    }
    turn.phase = 'in'
    turn.runs = [
      ...views(container).map(el => play(el, { opacity: [0, 1], transform: ['scale(0.96)', 'none'] }, { duration: IN, calm: 'in' })),
      ...glide(around, { duration: IN }),
    ]
    // A view the update kept (same element, new content) is still held at zero by its fade out.
    leaving.forEach(run => run.cancel())
    await Promise.all(turn.runs.map(run => run.finished))
    if (turns.get(container) === turn)
      turns.delete(container)
  })()
  return turn.done
}
