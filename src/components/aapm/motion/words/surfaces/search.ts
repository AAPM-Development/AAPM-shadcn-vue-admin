/**
 * Search that opens out of its own button: the icon button becomes the field. The field is cut open from the box of
 * the button, so the eye sees one thing growing, and the caret is in the input at once.
 */
import type { Playing } from '../play'

import { DURATION, play } from '../play'
import { boxFrames, claim, keep, poseOf } from './shared'

type Stop = () => void
type Entry = HTMLInputElement | HTMLTextAreaElement

/**
 * `field` is the box that holds the input (or the input itself); the page lays it out where it should open, usually
 * over the button. It is `hidden` while closed. Escape empties a filled field first and closes an empty one; leaving
 * an empty field closes it too, and a field with a value stays open. `[data-mw-search-close]` inside the field is a
 * close button for touch: it empties and closes. Emptying fires `input`, so the page hears about it.
 */
export function expandSearch(button: HTMLElement, field: HTMLElement): Stop {
  claim(button, 'search-expand')
  const entry = () => (field.matches('input, textarea') ? field : field.querySelector('input, textarea')) as Entry | null
  const before = { expanded: button.getAttribute('aria-expanded'), hidden: field.hidden }
  let open = false
  let run: Playing | undefined
  let turn = 0

  function mark(on: boolean) {
    open = on
    button.setAttribute('aria-expanded', String(on))
    button.toggleAttribute('data-mw-search-open', on)
  }
  /** Where the field is seen right now, when it is on its way: a reversal starts there. */
  const seen = () => (run ? poseOf(field, true) as unknown as Keyframe : undefined)
  function show() {
    if (open) {
      entry()?.focus({ preventScroll: true })
      return
    }
    const from = seen()
    const mine = ++turn
    run?.cancel()
    const box = button.getBoundingClientRect()
    field.hidden = false
    mark(true)
    const { small, full } = boxFrames(field, box)
    run = play(field, [from ?? small, full], { spring: 'settle', calm: 'in' })
    void run.finished.then(() => mine === turn && (run = undefined))
    entry()?.focus({ preventScroll: true })
  }
  function shut(refocus: boolean) {
    if (!open)
      return
    const from = seen()
    const mine = ++turn
    run?.cancel()
    mark(false)
    const { small, full } = boxFrames(field, button.getBoundingClientRect())
    const leaving = run = play(field, [from ?? full, { ...small, opacity: 0 }], { duration: DURATION.exit, ease: 'exit', calm: 'out', fill: 'forwards' })
    if (refocus)
      button.focus({ preventScroll: true })
    void leaving.finished.then(() => {
      if (mine !== turn)
        return
      field.hidden = true
      leaving.cancel()
      run = undefined
    })
  }
  function empty() {
    const input = entry()
    if (!input?.value)
      return
    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const keydown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open)
      return
    e.preventDefault()
    e.stopPropagation()
    if (entry()?.value)
      empty()
    else
      shut(true)
  }
  const focusout = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null
    if (!open || (next && field.contains(next)) || entry()?.value)
      return
    // Another window took the focus: the field is still where the user left it.
    if (!next && typeof document.hasFocus === 'function' && !document.hasFocus())
      return
    shut(false)
    if (!next)
      setTimeout(() => !open && (document.activeElement === document.body || !document.activeElement) && button.focus({ preventScroll: true }))
  }
  const click = (e: MouseEvent) => {
    if (!(e.target as Element).closest('[data-mw-search-close]'))
      return
    empty()
    shut(true)
  }

  if (entry()?.value) {
    field.hidden = false
    mark(true)
  }
  else {
    field.hidden = true
    mark(false)
  }
  button.addEventListener('click', show)
  field.addEventListener('keydown', keydown)
  field.addEventListener('focusout', focusout)
  field.addEventListener('click', click)
  return keep(button, 'search-expand', () => {
    button.removeEventListener('click', show)
    field.removeEventListener('keydown', keydown)
    field.removeEventListener('focusout', focusout)
    field.removeEventListener('click', click)
    turn++
    run?.cancel()
    run = undefined
    field.hidden = before.hidden
    button.removeAttribute('data-mw-search-open')
    if (before.expanded === null)
      button.removeAttribute('aria-expanded')
    else
      button.setAttribute('aria-expanded', before.expanded)
  })
}
