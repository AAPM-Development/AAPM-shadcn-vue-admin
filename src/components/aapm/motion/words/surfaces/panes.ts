/**
 * Panes with a direction: when a tab changes, the new pane comes in from the side its place in the row says and the
 * old one leaves the other way, so going right feels like going right. It only watches the panes, so it works with
 * any tab component that hides its panes (`hidden`, `data-state`) or takes them out of the page.
 */
import type { Playing } from '../play'

import { ghostOf } from '../live'
import { DURATION, isCalm, play } from '../play'
import { claim, keep } from './shared'

type Stop = () => void
interface Box { x: number, y: number, w: number, h: number }

export interface SlidePanesOptions {
  /** How far a pane travels, in px. */
  distance?: number
  /** A pane with more elements than this changes without a copy of the old one leaving. */
  limit?: number
}

/**
 * `container` holds the panes as its children; whichever is not `hidden` and not `data-state="inactive"` is the one
 * shown. The order of the children is the order of the tabs (a pane that is not in the page keeps its place through
 * the comment a framework leaves for it). Right to left pages mirror the direction. Calm mode: a short fade in.
 */
export function slidePanes(container: HTMLElement, { distance = 24, limit = 400 }: SlidePanesOptions = {}): Stop {
  claim(container, 'tabs-slide')
  const ghosts = new Set<HTMLElement>()
  const panes = () => ([...container.children] as HTMLElement[]).filter(el => !ghosts.has(el))
  const shown = () => panes().find(el => !el.hidden && el.dataset.state !== 'inactive')
  /** Place in the row. Elements and comments count: a pane that is away is a comment in most frameworks. */
  const placeOf = (pane: HTMLElement) => [...container.childNodes].filter(node => node.nodeType !== Node.TEXT_NODE && !ghosts.has(node as HTMLElement)).indexOf(pane)
  const boxOf = (pane: HTMLElement): Box => {
    const r = pane.getBoundingClientRect()
    const o = container.getBoundingClientRect()
    return { x: r.left - o.left + container.scrollLeft, y: r.top - o.top + container.scrollTop, w: r.width, h: r.height }
  }
  let current = shown()
  let place = current ? placeOf(current) : -1
  let box = current ? boxOf(current) : undefined
  let run: Playing | undefined
  let positioned = false

  function leave(old: HTMLElement, at: Box, way: number) {
    if (!positioned && !/absolute|fixed|relative|sticky/.test(getComputedStyle(container).position)) {
      container.style.position = 'relative'
      positioned = true
    }
    const ghost = ghostOf(old)
    ghost.hidden = false
    if (ghost.dataset.state)
      ghost.dataset.state = 'active'
    const room = container.clientHeight ? Math.max(0, container.clientHeight - (at.y - container.scrollTop)) : at.h
    ghost.style.cssText += `;position:absolute;left:${at.x - container.clientLeft}px;top:${at.y - container.clientTop}px;width:${at.w}px;height:${Math.min(at.h, room)}px;margin:0;box-sizing:border-box;overflow:hidden;pointer-events:none`
    ghosts.add(ghost)
    container.append(ghost)
    void play(ghost, { opacity: [1, 0], transform: ['none', `translateX(${-way * distance}px)`] }, { duration: DURATION.exit, ease: 'exit', fill: 'forwards' }).finished.then(() => {
      ghosts.delete(ghost)
      ghost.remove()
    })
  }
  function change() {
    const next = shown()
    if (next === current) {
      if (current && !run)
        box = boxOf(current)
      return
    }
    const old = current
    const from = place
    const at = box
    current = next
    place = next ? placeOf(next) : -1
    run?.cancel()
    run = undefined
    // One pane leaves at a time: a quick second change drops the copy that was still on its way out.
    ghosts.forEach(ghost => ghost.remove())
    ghosts.clear()
    if (!next) {
      box = undefined
      return
    }
    box = boxOf(next)
    const rtl = getComputedStyle(container).direction === 'rtl' ? -1 : 1
    const way = (place < from ? -1 : 1) * rtl
    if (old && at && at.w && !isCalm() && old.querySelectorAll('*').length <= limit)
      leave(old, at, way)
    const entering = run = play(next, { opacity: [0, 1], transform: [`translateX(${way * distance}px)`, 'none'] }, { duration: DURATION.base, calm: 'in' })
    void entering.finished.then(() => run === entering && (run = undefined))
  }

  const sizes = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => current && !run && (box = boxOf(current)))
    : undefined
  const watch = new MutationObserver((records) => {
    // New panes are watched too; a change inside a pane is none of this word's business.
    if (records.some(record => record.type === 'childList'))
      listen()
    change()
  })
  function listen() {
    watch.disconnect()
    watch.observe(container, { childList: true })
    sizes?.disconnect()
    sizes?.observe(container)
    for (const pane of panes()) {
      watch.observe(pane, { attributes: true, attributeFilter: ['hidden', 'data-state'] })
      sizes?.observe(pane)
    }
  }
  listen()
  return keep(container, 'tabs-slide', () => {
    watch.disconnect()
    sizes?.disconnect()
    run?.cancel()
    ghosts.forEach(ghost => ghost.remove())
    ghosts.clear()
    if (positioned)
      container.style.position = ''
  })
}
