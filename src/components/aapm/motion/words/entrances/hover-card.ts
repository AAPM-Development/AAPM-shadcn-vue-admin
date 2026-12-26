import type { Playing } from '../play'

import { DURATION, play } from '../play'
import { marker } from '../wayfinding/shared'

type Stop = () => void

export interface HoverCardOptions {
  /** Wait before it opens and before it closes, in ms. */
  open?: number
  close?: number
  /** Space between the trigger and the card, in px. The pointer may cross it. */
  gap?: number
}

let serial = 0
/**
 * A preview for a link. It opens after a moment of hovering or at once on keyboard focus, stays while the pointer is
 * on the link or the card, and closes with Escape. A finger does not hover: the link itself stays the way in.
 * The card sits below the link, or above it when there is no room, and never leaves the window.
 */
export function hoverCard(trigger: HTMLElement, card: HTMLElement, options: HoverCardOptions = {}): Stop {
  const { open: openAfter = 400, close: closeAfter = 150, gap = 8 } = options
  const marks = marker()
  const top = typeof card.showPopover === 'function'
  const style = card.getAttribute('style')
  let timer: ReturnType<typeof setTimeout> | undefined
  let run: Playing | undefined
  let shown = false

  if (!card.id)
    marks.set(card, 'id', `mw-hover-card-${++serial}`)
  if (top)
    marks.set(card, 'popover', 'manual')
  marks.set(card, 'hidden', '')
  marks.set(trigger, 'aria-controls', card.id)
  marks.set(trigger, 'aria-expanded', 'false')

  function place() {
    const at = trigger.getBoundingClientRect()
    const box = card.getBoundingClientRect()
    const below = at.bottom + gap + box.height <= window.innerHeight - 8 || at.top - gap - box.height < 8
    const left = Math.max(8, Math.min(at.left + at.width / 2 - box.width / 2, window.innerWidth - box.width - 8))
    Object.assign(card.style, { position: 'fixed', margin: '0', inset: 'auto', left: `${left}px`, top: `${below ? at.bottom + gap : at.top - gap - box.height}px`, transformOrigin: `${at.left + at.width / 2 - left}px ${below ? '0' : '100%'}` })
  }
  function show() {
    clearTimeout(timer)
    if (shown)
      return
    shown = true
    const from = run && !card.hidden ? Number(getComputedStyle(card).opacity) : 0
    run?.cancel()
    card.hidden = false
    if (top && !card.matches(':popover-open'))
      card.showPopover()
    place()
    trigger.setAttribute('aria-expanded', 'true')
    run = play(card, { opacity: [from, 1], transform: [`scale(${0.96 + from * 0.04})`, 'none'] }, { duration: 180, calm: 'in' })
    addEventListener('scroll', hide, { capture: true, passive: true })
    document.addEventListener('keydown', key, true)
  }
  function hide() {
    clearTimeout(timer)
    if (!shown)
      return
    shown = false
    trigger.setAttribute('aria-expanded', 'false')
    removeEventListener('scroll', hide, { capture: true })
    document.removeEventListener('keydown', key, true)
    if (card.contains(document.activeElement))
      trigger.focus()
    run?.cancel()
    const going = run = play(card, { opacity: [1, 0], transform: ['none', 'scale(0.98)'] }, { duration: DURATION.press, ease: 'exit', calm: 'out', fill: 'forwards' })
    void going.finished.then(() => {
      if (run === going)
        put()
    })
  }
  /** Out of sight, with nothing left on it. */
  function put() {
    if (top && card.matches(':popover-open'))
      card.hidePopover()
    card.hidden = true
    run?.cancel()
    run = undefined
  }
  function key(event: KeyboardEvent) {
    if (event.key !== 'Escape')
      return
    event.stopPropagation()
    hide()
  }
  const later = (event: PointerEvent) => {
    if (event.pointerType === 'touch')
      return
    clearTimeout(timer)
    timer = setTimeout(show, shown ? 0 : openAfter)
  }
  const leave = () => {
    clearTimeout(timer)
    timer = setTimeout(hide, closeAfter)
  }
  const focus = () => trigger.matches(':focus-visible') && show()
  const blur = (event: FocusEvent) => {
    const to = event.relatedTarget
    if (!(to instanceof Node && (card.contains(to) || trigger.contains(to))))
      hide()
  }
  for (const el of [trigger, card]) {
    el.addEventListener('pointerenter', later)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('focusout', blur)
  }
  trigger.addEventListener('focusin', focus)
  return () => {
    clearTimeout(timer)
    for (const el of [trigger, card]) {
      el.removeEventListener('pointerenter', later)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('focusout', blur)
    }
    trigger.removeEventListener('focusin', focus)
    removeEventListener('scroll', hide, { capture: true })
    document.removeEventListener('keydown', key, true)
    put()
    if (style === null)
      card.removeAttribute('style')
    else
      card.setAttribute('style', style)
    marks.restore()
  }
}
