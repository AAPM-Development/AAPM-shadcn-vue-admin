import type { Playing } from '../play'

import { DURATION, play } from '../play'
import { claim, glide, keep, neighbours, placesOf } from '../surfaces/shared'
import { marker } from '../wayfinding/shared'

type Stop = () => void

/**
 * Panels over panels. Every open child (`data-state="open"` or `[open]`) that has another one above it steps back:
 * `data-mw-depth` says how many lie on top of it, up to three, and the CSS of `.mw-stack-sheet` does the rest.
 */
export function stackSheets(root: HTMLElement): Stop {
  const marks = marker()
  let order: Element[] = []
  function sort() {
    const open = [...root.children].filter(el => el.matches('[open], [data-state="open"]'))
    order = [...order.filter(el => open.includes(el)), ...open.filter(el => !order.includes(el))]
    for (const el of root.children) {
      const above = order.includes(el) ? Math.min(3, order.length - 1 - order.indexOf(el)) : 0
      marks.set(el, 'data-mw-depth', above ? String(above) : null)
      marks.set(el, 'inert', above ? '' : null)
    }
  }
  const watch = new MutationObserver(sort)
  watch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'data-state'] })
  sort()
  return () => {
    watch.disconnect()
    marks.restore()
  }
}

/**
 * A dialog that has to be answered. Escape and a press on the backdrop do not close it; it gives one small pulse and
 * puts the focus on its main button (`[data-mw-primary]`, else the last button). Calm: an outline shows for a moment.
 */
export function refuseDismiss(dialog: HTMLDialogElement): Stop {
  let run: Playing | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  function refuse() {
    run?.cancel()
    run = play(dialog, { transform: ['none', 'scale(1.02)', 'none'] }, { duration: 180, ease: 'through' })
    dialog.setAttribute('data-mw-refused', '')
    clearTimeout(timer)
    timer = setTimeout(() => dialog.removeAttribute('data-mw-refused'), 480)
    const main = dialog.querySelector<HTMLElement>('[data-mw-primary]') ?? [...dialog.querySelectorAll<HTMLElement>('button')].at(-1)
    main?.focus()
  }
  // Preventing `cancel` alone is not enough: a browser may close on a second Escape without asking.
  const key = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented)
      return
    event.preventDefault()
    refuse()
  }
  const cancel = (event: Event) => event.target === dialog && event.preventDefault()
  const press = (event: MouseEvent) => {
    if (event.target !== dialog)
      return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
      refuse()
  }
  dialog.addEventListener('keydown', key)
  dialog.addEventListener('cancel', cancel)
  dialog.addEventListener('click', press)
  return () => {
    dialog.removeEventListener('keydown', key)
    dialog.removeEventListener('cancel', cancel)
    dialog.removeEventListener('click', press)
    clearTimeout(timer)
    dialog.removeAttribute('data-mw-refused')
    run?.cancel()
  }
}

/**
 * The browser's own `<details>`, unfolding. The content is uncovered, what follows glides to its new place, and
 * closing waits for the way back before `open` leaves. Find in page, `name` groups and printing work as before.
 */
export function details(el: HTMLDetailsElement): Stop {
  claim(el, 'details')
  let runs: Playing[] = []
  let closing = false
  const body = () => [...el.children].filter(child => child.tagName !== 'SUMMARY')
  const settle = () => {
    runs.forEach(run => run.cancel())
    runs = []
  }
  const press = (event: MouseEvent) => {
    const summary = el.querySelector(':scope > summary')
    if (event.defaultPrevented || !summary?.contains(event.target as Node) || (event.target as Element).closest('a, input, select, textarea'))
      return
    event.preventDefault()
    const around = placesOf(neighbours(el))
    settle()
    if (el.open && !closing) {
      closing = true
      el.setAttribute('data-mw-closing', '')
      // Take it out of the page to learn where the rest belongs, let the rest go there, and fade the content meanwhile.
      const gone = runs = body().map(child => play(child, { opacity: [1, 0], clipPath: ['inset(0)', 'inset(0 0 100% 0)'] }, { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' }))
      void Promise.all(gone.map(run => run.finished)).then(() => {
        if (runs !== gone)
          return
        const from = placesOf([...around.keys()])
        closing = false
        el.open = false
        el.removeAttribute('data-mw-closing')
        settle()
        runs = glide(from, { duration: DURATION.base })
      })
      return
    }
    closing = false
    el.removeAttribute('data-mw-closing')
    el.open = true
    runs = [
      ...body().map(child => play(child, { opacity: [0, 1], clipPath: ['inset(0 0 100% 0)', 'inset(0)'] }, { calm: 'in' })),
      ...glide(around, { duration: DURATION.enter }),
    ]
  }
  el.addEventListener('click', press)
  return keep(el, 'details', () => {
    el.removeEventListener('click', press)
    settle()
    if (closing)
      el.open = false
    el.removeAttribute('data-mw-closing')
  })
}
