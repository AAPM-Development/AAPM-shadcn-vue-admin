import type { Playing } from '../play'

import { DURATION, play } from '../play'
import { claim, glide, keep, neighbours, placesOf } from '../surfaces/shared'
import { marker, reach } from '../wayfinding/shared'

export interface WizardOptions {
  start?: number
  onChange?: (index: number) => void
}
/**
 * A long form in steps. The panes are `[data-mw-step]`; going forward first checks the fields of the one that shows,
 * then the next comes in from the right while the old one leaves to the left, and the other way round going back. A
 * hidden pane is still part of the form and is posted with it. `[data-mw-steps] > *` marks the current step.
 */
export function wizard(root: HTMLElement, options: WizardOptions = {}): { stop: () => void, go: (index: number) => boolean, next: () => boolean, back: () => boolean } {
  claim(root, 'wizard')
  const marks = marker()
  const panes = [...root.querySelectorAll<HTMLElement>('[data-mw-step]')]
  const steps = [...root.querySelectorAll<HTMLElement>('[data-mw-steps] > *')]
  let at = Math.max(0, Math.min(panes.length - 1, options.start ?? 0))
  let runs: Playing[] = []
  let settle = () => {}

  function mark() {
    panes.forEach((pane, i) => {
      pane.hidden = i !== at
      marks.set(pane, 'inert', i === at ? null : '')
    })
    steps.forEach((step, i) => {
      marks.set(step, 'aria-current', i === at ? 'step' : null)
      marks.set(step, 'data-mw-done', i < at ? '' : null)
    })
  }
  const valid = (pane: HTMLElement) => {
    for (const field of pane.querySelectorAll<HTMLInputElement>('input, select, textarea')) {
      if (!field.reportValidity())
        return false
    }
    return true
  }
  function go(index: number): boolean {
    if (index === at || !panes[index])
      return false
    // Every pane that is passed on the way forward has to be right.
    if (index > at && !valid(panes[at]!))
      return false
    if (index > at + 1) {
      for (let i = at + 1; i < index; i++) {
        const bad = [...panes[i]!.querySelectorAll<HTMLInputElement>('input, select, textarea')].some(field => !field.checkValidity())
        if (bad) {
          go(i)
          valid(panes[i]!)
          return false
        }
      }
    }
    settle()
    const old = panes[at]!
    const way = index > at ? 1 : -1
    const around = placesOf(neighbours(old).filter(el => !panes.includes(el)))
    const place = { top: old.offsetTop, left: old.offsetLeft, width: old.offsetWidth }
    at = index
    mark()
    const pane = panes[at]!
    // The old pane stays for the length of its way out, over the new one and out of the layout.
    old.hidden = false
    const style = old.getAttribute('style')
    Object.assign(old.style, { position: 'absolute', top: `${place.top}px`, left: `${place.left}px`, width: `${place.width}px`, margin: '0' })
    settle = () => {
      settle = () => {}
      runs.forEach(run => run.cancel())
      runs = []
      if (style === null)
        old.removeAttribute('style')
      else
        old.setAttribute('style', style)
      old.hidden = old !== panes[at]
    }
    const done = settle
    const out = play(old, { opacity: [1, 0], transform: ['none', `translateX(${-24 * way}px)`] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
    runs = [
      out,
      play(pane, { opacity: [0, 1], transform: [`translateX(${32 * way}px)`, 'none'] }, { duration: DURATION.enter, delay: 60, calm: 'in' }),
      ...glide(around),
    ]
    void Promise.all(runs.map(run => run.finished)).then(() => settle === done && done())
    reach(pane.querySelector<HTMLElement>('h1, h2, h3, h4, legend, [data-mw-title]') ?? pane)
    options.onChange?.(at)
    return true
  }
  mark()
  return {
    go,
    next: () => go(at + 1),
    back: () => go(at - 1),
    stop: keep(root, 'wizard', () => {
      settle()
      panes.forEach(pane => (pane.hidden = false))
      marks.restore()
    }),
  }
}
