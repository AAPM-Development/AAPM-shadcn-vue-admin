/**
 * Speed dial: a round action button that opens a few actions of its own. They rise out of the button one after the
 * other and return to it in reverse. It is a disclosure, not a menu: the actions stay real buttons or links in the
 * tab order, and the arrow keys are an extra way through them.
 */
import type { Playing } from '../play'

import { DURATION, play, staggerDelay } from '../play'
import { claim, keep, poseOf } from './shared'

type Stop = () => void

function centre(el: Element) {
  const box = el.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}
const OPPOSITE: Record<string, string> = { ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp', ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' }

/**
 * `root` holds the button (`[data-mw-dial]`) and its actions (`[data-mw-dial-item]`), laid out by the page. The button
 * toggles (`aria-expanded`, `data-mw-open` on the root); closed actions are `inert`. Escape, a press outside, leaving
 * with Tab and choosing an action close it; the focus returns to the button unless it has gone somewhere of its own.
 * The arrow key that points from the button to its actions walks out through them, the opposite one walks back.
 */
export function speedDial(root: HTMLElement): Stop {
  claim(root, 'fab-menu')
  const button = () => root.querySelector<HTMLElement>('[data-mw-dial]')
  /** Nearest to the button first: that is the order they leave it in, however the page has laid them out. */
  const items = () => {
    const all = [...root.querySelectorAll<HTMLElement>('[data-mw-dial-item]')]
    const home = button()
    if (!home)
      return all
    const from = centre(home)
    const far = new Map(all.map((el) => {
      const at = centre(el)
      return [el, Math.hypot(at.x - from.x, at.y - from.y)]
    }))
    return all.sort((a, b) => far.get(a)! - far.get(b)!)
  }
  const before = button()?.getAttribute('aria-expanded') ?? null
  const runs = new Map<HTMLElement, Playing>()
  let open = false
  let turn = 0

  const mark = () => {
    button()?.setAttribute('aria-expanded', String(open))
    for (const item of items())
      item.toggleAttribute('inert', !open)
  }
  /** The place of the button as seen from an action at rest: where it comes from and where it returns to. */
  function away(item: HTMLElement) {
    const home = button()
    if (!home)
      return { transform: 'scale(0.6)', opacity: 0 }
    const from = centre(home)
    const at = centre(item)
    return { transform: `translate(${from.x - at.x}px, ${from.y - at.y}px) scale(0.6)`, opacity: 0 }
  }
  function move(opening: boolean) {
    const order = opening ? items() : items().reverse()
    // Where each one is seen now (half way out, say), then where it lies once nothing moves it.
    const seen = new Map(order.map(item => [item, runs.has(item) ? poseOf(item) : undefined]))
    runs.forEach(run => run.cancel())
    runs.clear()
    order.forEach((item, i) => {
      const rest = { transform: 'none', opacity: 1 }
      const gone = away(item)
      const from = seen.get(item) ?? (opening ? gone : rest)
      const run = opening
        ? play(item, [from, rest], { duration: DURATION.base, delay: staggerDelay(i, order.length), calm: 'in' })
        : play(item, [from, gone], { duration: DURATION.exit, ease: 'exit', delay: staggerDelay(i, order.length), calm: 'out', fill: 'both' })
      runs.set(item, run)
    })
    return Promise.all([...runs.values()].map(run => run.finished))
  }
  function show() {
    if (open || !button())
      return
    open = true
    turn++
    root.dataset.mwOpen = ''
    mark()
    const mine = turn
    void move(true).then(() => mine === turn && runs.clear())
    document.addEventListener('pointerdown', outside, true)
  }
  function hide(refocus: boolean) {
    if (!open)
      return
    open = false
    const mine = ++turn
    document.removeEventListener('pointerdown', outside, true)
    const inside = root.contains(document.activeElement) && document.activeElement !== button()
    mark()
    if (refocus && inside)
      button()?.focus({ preventScroll: true })
    void move(false).then(() => {
      if (mine !== turn)
        return
      delete root.dataset.mwOpen
      runs.forEach(run => run.cancel())
      runs.clear()
    })
  }
  function outside(e: Event) {
    if (root.contains(e.target as Node))
      return
    const inside = root.contains(document.activeElement)
    hide(false)
    // The press itself takes the focus away; if it lands on nothing, the button gets it back.
    if (inside)
      setTimeout(() => (document.activeElement === document.body || !document.activeElement) && button()?.focus({ preventScroll: true }))
  }
  const click = (e: MouseEvent) => {
    const target = e.target as Element
    const home = button()
    if (home?.contains(target))
      return open ? hide(false) : show()
    if (open && target.closest('[data-mw-dial-item]'))
      hide(true)
  }
  /** The arrow key that leads from the button to its farthest action. */
  function outward(): string {
    const home = button()
    const last = items().at(-1)
    if (!home || !last)
      return 'ArrowUp'
    const from = centre(home)
    const to = centre(last)
    if (Math.abs(to.y - from.y) >= Math.abs(to.x - from.x))
      return to.y <= from.y ? 'ArrowUp' : 'ArrowDown'
    return to.x < from.x ? 'ArrowLeft' : 'ArrowRight'
  }
  const keydown = (e: KeyboardEvent) => {
    const home = button()
    if (!home)
      return
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      e.stopPropagation()
      hide(false)
      home.focus({ preventScroll: true })
      return
    }
    const out = outward()
    const list = items()
    const at = list.indexOf(document.activeElement as HTMLElement)
    const onButton = document.activeElement === home
    if (at < 0 && !onButton)
      return
    let next: HTMLElement | undefined
    if (e.key === out)
      next = onButton ? list[0] : list[Math.min(at + 1, list.length - 1)]
    else if (e.key === OPPOSITE[out] && !onButton)
      next = at === 0 ? home : list[at - 1]
    else if (e.key === 'Home' && !onButton)
      next = list[0]
    else if (e.key === 'End' && !onButton)
      next = list.at(-1)
    if (!next)
      return
    e.preventDefault()
    show()
    next.focus({ preventScroll: true })
  }
  const focusout = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null
    if (open && next && !root.contains(next))
      hide(false)
  }

  mark()
  root.addEventListener('click', click)
  root.addEventListener('keydown', keydown)
  root.addEventListener('focusout', focusout)
  return keep(root, 'fab-menu', () => {
    root.removeEventListener('click', click)
    root.removeEventListener('keydown', keydown)
    root.removeEventListener('focusout', focusout)
    document.removeEventListener('pointerdown', outside, true)
    turn++
    runs.forEach(run => run.cancel())
    runs.clear()
    delete root.dataset.mwOpen
    for (const item of root.querySelectorAll('[data-mw-dial-item]'))
      item.removeAttribute('inert')
    const home = button()
    if (before === null)
      home?.removeAttribute('aria-expanded')
    else
      home?.setAttribute('aria-expanded', before)
  })
}
